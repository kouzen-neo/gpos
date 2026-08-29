use super::{uid, AR, AppError, Db};
use crate::models::*;
use axum::{extract::State, http::StatusCode, Json};

// --- ORDERS ---

// All inserts run inside a single transaction: if any order_line insert fails,
// the order header is rolled back automatically — no orphaned records.
// Price is verified from SQLite `items` table to protect financial integrity.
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
                // If custom/unlisted service, price cannot be negative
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
