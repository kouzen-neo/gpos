use super::{uid, AR, AppError, Db};
use crate::models::*;
use axum::{
    extract::{Path, State},
    http::StatusCode,
    Json,
};
use serde::{Deserialize, Serialize};
use sqlx::SqlitePool;

#[derive(Debug, Serialize, Deserialize)]
pub struct OrderDetail {
    pub id: String,
    pub total: i64,
    pub status: String,
    pub payment: String,
    pub note: String,
    pub created_at: String,
    pub lines: Vec<OrderLineDetail>,
}

#[derive(Debug, Serialize, Deserialize, sqlx::FromRow)]
pub struct OrderLineDetail {
    pub id: String,
    pub item_id: String,
    pub name: String,
    pub unit: String,
    pub qty: i64,
    pub unit_price: i64,
    pub note: String,
}

// --- ORDERS ---

pub async fn create_order(
    State(db): State<Db>,
    Json(body): Json<CreateOrder>,
) -> AR<(StatusCode, Json<Order>)> {
    let (order, created) = save_order(&db, body).await?;
    let status = if created { StatusCode::CREATED } else { StatusCode::OK };
    Ok((status, Json(order)))
}

async fn find_order(db: &SqlitePool, id: &str) -> Result<Option<Order>, sqlx::Error> {
    sqlx::query_as::<_, Order>(
        "SELECT id, total, status, payment, note, created_at, paid FROM orders WHERE id = ?",
    )
    .bind(id)
    .fetch_optional(db)
    .await
}

/// An order with this id is already stored: the client is retrying.
fn already_saved(order: Order, total: i64) -> AR<(Order, bool)> {
    if order.total != total {
        return Err(AppError::Conflict("Nomor order sudah dipakai order lain".into()));
    }
    Ok((order, false))
}

/// Validate and store an order. Returns the order and whether it was newly created.
pub async fn save_order(db: &SqlitePool, body: CreateOrder) -> AR<(Order, bool)> {
    let bad = |msg: &str| Err(AppError::BadRequest(msg.into()));

    if body.lines.is_empty() {
        return bad("Keranjang kosong");
    }
    if !["tunai", "qris", "transfer"].contains(&body.payment.as_str()) {
        return bad("Metode pembayaran tidak valid");
    }
    let mut total: i64 = 0;
    for line in &body.lines {
        if !(1..=MAX_QTY).contains(&line.qty) {
            return bad("Jumlah barang tidak valid");
        }
        if !(0..=MAX_PRICE).contains(&line.unit_price) {
            return bad("Harga barang tidak valid");
        }
        total += line.qty * line.unit_price;
    }

    let order_id = match body.id {
        Some(id) => {
            let ok = (1..=64).contains(&id.len())
                && id.chars().all(|c| c.is_ascii_alphanumeric() || c == '-');
            if !ok {
                return bad("Nomor order tidak valid");
            }
            // Before the price check: a retry must succeed even if prices changed since.
            if let Some(order) = find_order(db, &id).await? {
                return already_saved(order, total);
            }
            id
        }
        None => uid(),
    };

    // A live sale must match the catalog, otherwise the receipt and the books differ.
    // An offline sale is already done, so its receipt is the truth.
    if !body.offline {
        for line in &body.lines {
            let price: Option<i64> = sqlx::query_scalar("SELECT price FROM items WHERE id = ?")
                .bind(&line.item_id)
                .fetch_optional(db)
                .await?;
            if price.is_some_and(|p| p != line.unit_price) {
                return Err(AppError::Conflict(format!(
                    "Harga {} sudah berubah. Cek total, lalu bayar lagi.",
                    line.name
                )));
            }
        }
    }

    let paid = if body.payment == "tunai" { body.paid } else { None };
    if paid.is_some_and(|p| p < total) {
        return bad("Uang diterima kurang dari total");
    }

    let now = chrono::Local::now();
    let created_at = match body.created_at.filter(|_| body.offline) {
        Some(s) => match chrono::DateTime::parse_from_rfc3339(&s) {
            // A device clock running ahead must not put sales in the future.
            Ok(t) => t.with_timezone(&chrono::Local).min(now),
            Err(_) => return bad("Waktu transaksi tidak valid"),
        },
        None => now,
    }
    .to_rfc3339();

    let mut tx = db.begin().await?;
    let inserted = sqlx::query(
        "INSERT INTO orders (id, total, status, payment, note, created_at, paid) \
         VALUES (?,?,'paid',?,?,?,?) ON CONFLICT(id) DO NOTHING",
    )
    .bind(&order_id)
    .bind(total)
    .bind(&body.payment)
    .bind(&body.note)
    .bind(&created_at)
    .bind(paid)
    .execute(&mut *tx)
    .await?
    .rows_affected();

    if inserted == 0 {
        // The same order arrived twice at the same moment.
        tx.rollback().await?;
        let order = find_order(db, &order_id).await?.ok_or(AppError::NotFound)?;
        return already_saved(order, total);
    }

    for line in &body.lines {
        sqlx::query(
            "INSERT INTO order_lines \
             (id, order_id, item_id, name, unit, qty, unit_price, note) \
             VALUES (?,?,?,?,?,?,?,?)",
        )
        .bind(uid())
        .bind(&order_id)
        .bind(&line.item_id)
        .bind(&line.name)
        .bind(&line.unit)
        .bind(line.qty)
        .bind(line.unit_price)
        .bind(&line.note)
        .execute(&mut *tx)
        .await?;
    }
    tx.commit().await?;

    let order = Order {
        id: order_id,
        total,
        status: "paid".into(),
        payment: body.payment,
        note: body.note,
        created_at,
        paid,
    };
    Ok((order, true))
}

pub async fn list_orders(State(db): State<Db>) -> AR<Json<Vec<Order>>> {
    let rows = sqlx::query_as::<_, Order>(
        "SELECT id, total, status, payment, note, created_at, paid \
         FROM orders ORDER BY created_at DESC",
    )
    .fetch_all(&*db)
    .await?;
    Ok(Json(rows))
}

pub async fn get_order(
    State(db): State<Db>,
    Path(id): Path<String>,
) -> AR<Json<OrderDetail>> {
    let order = find_order(&db, &id).await?.ok_or(AppError::NotFound)?;

    let lines = sqlx::query_as::<_, OrderLineDetail>(
        "SELECT id, item_id, name, unit, qty, unit_price, note FROM order_lines WHERE order_id = ?",
    )
    .bind(&id)
    .fetch_all(&*db)
    .await?;

    Ok(Json(OrderDetail {
        id: order.id,
        total: order.total,
        status: order.status,
        payment: order.payment,
        note: order.note,
        created_at: order.created_at,
        lines,
    }))
}
