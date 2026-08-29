use crate::models::*;
use axum::{
    extract::{Path, State},
    http::StatusCode,
    Json,
};
use sqlx::SqlitePool;
use std::sync::Arc;
use uuid::Uuid;

pub type Db = Arc<SqlitePool>;

fn uid() -> String {
    Uuid::new_v4().to_string()
}

// --- ITEMS ---
pub async fn list_items(State(db): State<Db>) -> Json<Vec<Item>> {
    let rows = sqlx::query_as::<_, Item>("SELECT id, name, price, category_id, unit, is_service, pinned FROM items ORDER BY pinned DESC, name")
        .fetch_all(&*db)
        .await
        .unwrap_or_default();
    Json(rows)
}

pub async fn list_categories(State(db): State<Db>) -> Json<Vec<Category>> {
    let rows = sqlx::query_as::<_, Category>("SELECT id, name, kind FROM categories ORDER BY name")
        .fetch_all(&*db)
        .await
        .unwrap_or_default();
    Json(rows)
}

pub async fn create_category(
    State(db): State<Db>,
    Json(body): Json<CreateCategory>,
) -> (StatusCode, Json<Category>) {
    let cat = Category {
        id: slug(&body.name),
        name: body.name.trim().to_string(),
        kind: "umum".into(),
    };
    sqlx::query("INSERT OR IGNORE INTO categories (id, name, kind) VALUES (?,?,?)")
        .bind(&cat.id)
        .bind(&cat.name)
        .bind(&cat.kind)
        .execute(&*db)
        .await
        .expect("insert category failed");
    (StatusCode::CREATED, Json(cat))
}

// Turn a category name into a stable id (e.g. "Minuman Dingin" -> "minuman-dingin").
fn slug(name: &str) -> String {
    name.trim()
        .to_lowercase()
        .split_whitespace()
        .collect::<Vec<_>>()
        .join("-")
}

pub async fn update_category(
    State(db): State<Db>,
    Path(id): Path<String>,
    Json(body): Json<CreateCategory>,
) -> StatusCode {
    let res = sqlx::query("UPDATE categories SET name=? WHERE id=?")
        .bind(body.name.trim())
        .bind(&id)
        .execute(&*db)
        .await;
    match res {
        Ok(r) if r.rows_affected() > 0 => StatusCode::OK,
        _ => StatusCode::NOT_FOUND,
    }
}

pub async fn delete_category(State(db): State<Db>, Path(id): Path<String>) -> StatusCode {
    if id == "uncategorized" {
        // Deleting the catch-all purges all its items too.
        sqlx::query("DELETE FROM items WHERE category_id='uncategorized'")
            .execute(&*db)
            .await
            .expect("delete uncategorized items failed");
        let res = sqlx::query("DELETE FROM categories WHERE id='uncategorized'")
            .execute(&*db)
            .await
            .unwrap();
        return if res.rows_affected() > 0 {
            StatusCode::NO_CONTENT
        } else {
            StatusCode::NOT_FOUND
        };
    }
    // Ensure the catch-all exists, then reassign this category's items to it.
    sqlx::query("INSERT OR IGNORE INTO categories (id, name, kind) VALUES ('uncategorized','Tanpa Kategori','umum')")
        .execute(&*db)
        .await
        .expect("ensure uncategorized failed");
    sqlx::query("UPDATE items SET category_id='uncategorized' WHERE category_id=?")
        .bind(&id)
        .execute(&*db)
        .await
        .expect("reassign items failed");
    let res = sqlx::query("DELETE FROM categories WHERE id=?")
        .bind(&id)
        .execute(&*db)
        .await
        .unwrap();
    if res.rows_affected() > 0 {
        StatusCode::NO_CONTENT
    } else {
        StatusCode::NOT_FOUND
    }
}

pub async fn create_item(
    State(db): State<Db>,
    Json(body): Json<CreateItem>,
) -> (StatusCode, Json<Item>) {
    let item = Item {
        id: uid(),
        name: body.name,
        price: body.price,
        category_id: body.category_id,
        unit: body.unit,
        is_service: body.is_service,
        pinned: body.pinned,
    };
    sqlx::query(
        "INSERT INTO items (id, name, price, category_id, unit, is_service, pinned) VALUES (?,?,?,?,?,?,?)",
    )
    .bind(&item.id)
    .bind(&item.name)
    .bind(item.price)
    .bind(&item.category_id)
    .bind(&item.unit)
    .bind(item.is_service)
    .bind(item.pinned)
    .execute(&*db)
    .await
    .expect("insert item failed");
    (StatusCode::CREATED, Json(item))
}

pub async fn update_item(
    State(db): State<Db>,
    Path(id): Path<String>,
    Json(body): Json<CreateItem>,
) -> StatusCode {
    let res = sqlx::query(
        "UPDATE items SET name=?, price=?, category_id=?, unit=?, is_service=?, pinned=? WHERE id=?",
    )
    .bind(&body.name)
    .bind(body.price)
    .bind(&body.category_id)
    .bind(&body.unit)
    .bind(body.is_service)
    .bind(body.pinned)
    .bind(&id)
    .execute(&*db)
    .await;
    match res {
        Ok(r) if r.rows_affected() > 0 => StatusCode::OK,
        _ => StatusCode::NOT_FOUND,
    }
}

pub async fn delete_item(State(db): State<Db>, Path(id): Path<String>) -> StatusCode {
    let res = sqlx::query("DELETE FROM items WHERE id=?")
        .bind(&id)
        .execute(&*db)
        .await
        .unwrap();
    if res.rows_affected() > 0 {
        StatusCode::NO_CONTENT
    } else {
        StatusCode::NOT_FOUND
    }
}

// --- ORDERS ---
pub async fn create_order(
    State(db): State<Db>,
    Json(body): Json<CreateOrder>,
) -> (StatusCode, Json<Order>) {
    let order_id = uid();
    let total: i64 = body.lines.iter().map(|l| l.qty * l.unit_price).sum();
    let now = chrono::Local::now().to_rfc3339();

    sqlx::query("INSERT INTO orders (id, total, status, payment, note, created_at) VALUES (?,?,?,?,?,?)")
        .bind(&order_id)
        .bind(total)
        .bind("paid")
        .bind(&body.payment)
        .bind(&body.note)
        .bind(&now)
        .execute(&*db)
        .await
        .expect("insert order failed");

    for line in &body.lines {
        sqlx::query(
            "INSERT INTO order_lines (id, order_id, item_id, name, unit, qty, unit_price, note) VALUES (?,?,?,?,?,?,?,?)",
        )
        .bind(uid())
        .bind(&order_id)
        .bind(&line.item_id)
        .bind(&line.name)
        .bind(&line.unit)
        .bind(line.qty)
        .bind(line.unit_price)
        .bind(&line.note)
        .execute(&*db)
        .await
        .expect("insert line failed");
    }

    (StatusCode::CREATED, Json(Order { id: order_id, total, status: "paid".into(), payment: body.payment, note: body.note, created_at: now }))
}

pub async fn list_orders(State(db): State<Db>) -> Json<Vec<Order>> {
    let rows = sqlx::query_as::<_, Order>("SELECT id, total, status, created_at FROM orders ORDER BY created_at DESC")
        .fetch_all(&*db)
        .await
        .unwrap_or_default();
    Json(rows)
}

pub async fn daily_report(State(db): State<Db>) -> Json<Vec<serde_json::Value>> {
    // Last 7 days, one row per day: date, weekday label, total omzet, order count.
    use sqlx::Row;
    use chrono::Datelike;
    let rows = sqlx::query(
        "SELECT substr(created_at,1,10) AS day, SUM(total) AS total, COUNT(*) AS cnt \
         FROM orders WHERE created_at >= datetime('now','-6 days') \
         GROUP BY day ORDER BY day ASC",
    )
    .fetch_all(&*db)
    .await
    .unwrap_or_default();

    let hari = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
    let out: Vec<serde_json::Value> = rows
        .iter()
        .map(|r| {
            let day: String = r.get("day");
            let total: i64 = r.get("total");
            let cnt: i64 = r.get("cnt");
            let wd = chrono::NaiveDate::parse_from_str(&day, "%Y-%m-%d")
                .map(|d| hari[d.weekday().num_days_from_sunday() as usize])
                .unwrap_or("?");
            serde_json::json!({ "date": day, "hari": wd, "omzet": total, "count": cnt })
        })
        .collect();
    Json(out)
}

// Dashboard snapshot for today: omzet, order count, top item, yesterday's omzet.
pub async fn orders_today(State(db): State<Db>) -> Json<serde_json::Value> {
    use sqlx::Row;
    let today = chrono::Local::now().format("%Y-%m-%d").to_string();

    let omzet: i64 = sqlx::query_scalar(
        "SELECT COALESCE(SUM(total),0) FROM orders WHERE substr(created_at,1,10) = ?",
    )
    .bind(&today)
    .fetch_one(&*db)
    .await
    .unwrap_or(0);

    let count: i64 = sqlx::query_scalar(
        "SELECT COUNT(*) FROM orders WHERE substr(created_at,1,10) = ?",
    )
    .bind(&today)
    .fetch_one(&*db)
    .await
    .unwrap_or(0);

    let yesterday = (chrono::Local::now() - chrono::Duration::days(1))
        .format("%Y-%m-%d")
        .to_string();
    let omzet_yesterday: i64 = sqlx::query_scalar(
        "SELECT COALESCE(SUM(total),0) FROM orders WHERE substr(created_at,1,10) = ?",
    )
    .bind(&yesterday)
    .fetch_one(&*db)
    .await
    .unwrap_or(0);

    let top: Option<String> = sqlx::query(
        "SELECT ol.name AS name, SUM(ol.qty) AS q \
         FROM order_lines ol JOIN orders o ON o.id = ol.order_id \
         WHERE substr(o.created_at,1,10) = ? \
         GROUP BY ol.name ORDER BY q DESC LIMIT 1",
    )
    .bind(&today)
    .fetch_optional(&*db)
    .await
    .unwrap_or_default()
    .map(|r| r.get::<String, _>("name"));

    Json(serde_json::json!({
        "omzet": omzet,
        "count": count,
        "omzet_yesterday": omzet_yesterday,
        "top_item": top.unwrap_or_else(|| "-".into()),
    }))
}
