use super::{uid, AR, AppError, Db};
use crate::models::*;
use axum::{
    extract::{Path, State},
    http::StatusCode,
    Json,
};
use serde::{Deserialize, Serialize};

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
    if body.lines.is_empty() {
        return Err(AppError::BadRequest("Order lines cannot be empty".into()));
    }

    let mut total: i64 = 0;
    let mut validated_lines = Vec::with_capacity(body.lines.len());

    let mut tx = db.begin().await?;

    for line in &body.lines {
        if line.qty <= 0 {
            return Err(AppError::BadRequest(
                "Item quantity must be greater than 0".into(),
            ));
        }

        // Query the authoritative item price and details from database
        let db_item = sqlx::query_as::<_, Item>(
            "SELECT id, name, price, category_id, unit, is_service, pinned \
             FROM items WHERE id = ?",
        )
        .bind(&line.item_id)
        .fetch_optional(&mut *tx)
        .await?;

        let (unit_price, item_name, unit) = match db_item {
            Some(it) => (it.price, it.name, it.unit),
            None => {
                if line.unit_price < 0 {
                    return Err(AppError::BadRequest(
                        "Unit price cannot be negative".into(),
                    ));
                }
                (line.unit_price, line.name.clone(), line.unit.clone())
            }
        };

        total += line.qty * unit_price;
        validated_lines.push((
            line.item_id.clone(),
            item_name,
            unit,
            line.qty,
            unit_price,
            line.note.clone(),
        ));
    }

    let order_id = uid();
    let now = chrono::Local::now().to_rfc3339();

    sqlx::query(
        "INSERT INTO orders (id, total, status, payment, note, created_at) \
         VALUES (?,?,?,?,?,?)",
    )
    .bind(&order_id)
    .bind(total)
    .bind("paid")
    .bind(&body.payment)
    .bind(&body.note)
    .bind(&now)
    .execute(&mut *tx)
    .await?;

    for (item_id, name, unit, qty, unit_price, note) in validated_lines {
        sqlx::query(
            "INSERT INTO order_lines \
             (id, order_id, item_id, name, unit, qty, unit_price, note) \
             VALUES (?,?,?,?,?,?,?,?)",
        )
        .bind(uid())
        .bind(&order_id)
        .bind(&item_id)
        .bind(&name)
        .bind(&unit)
        .bind(qty)
        .bind(unit_price)
        .bind(&note)
        .execute(&mut *tx)
        .await?;
    }

    tx.commit().await?;

    Ok((
        StatusCode::CREATED,
        Json(Order {
            id: order_id,
            total,
            status: "paid".into(),
            payment: body.payment,
            note: body.note,
            created_at: now,
        }),
    ))
}

pub async fn list_orders(State(db): State<Db>) -> AR<Json<Vec<Order>>> {
    let rows = sqlx::query_as::<_, Order>(
        "SELECT id, total, status, payment, note, created_at \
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
    let order = sqlx::query_as::<_, Order>(
        "SELECT id, total, status, payment, note, created_at FROM orders WHERE id = ?",
    )
    .bind(&id)
    .fetch_optional(&*db)
    .await?
    .ok_or(AppError::NotFound)?;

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
