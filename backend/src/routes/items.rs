use super::{uid, AR, AppError, Db};
use crate::models::*;
use axum::{
    extract::{Path, State},
    http::StatusCode,
    Json,
};

// --- CATEGORIES ---

pub async fn list_categories(State(db): State<Db>) -> AR<Json<Vec<Category>>> {
    let rows = sqlx::query_as::<_, Category>(
        "SELECT id, name, kind FROM categories ORDER BY name",
    )
    .fetch_all(&*db)
    .await?;
    Ok(Json(rows))
}

pub async fn create_category(
    State(db): State<Db>,
    Json(body): Json<CreateCategory>,
) -> AR<(StatusCode, Json<Category>)> {
    let cat = Category {
        id: slug(&body.name),
        name: body.name.trim().to_string(),
        kind: "umum".into(),
    };
    // INSERT OR IGNORE: rows_affected == 0 means slug already exists.
    let res = sqlx::query(
        "INSERT OR IGNORE INTO categories (id, name, kind) VALUES (?,?,?)",
    )
    .bind(&cat.id)
    .bind(&cat.name)
    .bind(&cat.kind)
    .execute(&*db)
    .await?;
    if res.rows_affected() == 0 {
        return Err(AppError::Conflict);
    }
    Ok((StatusCode::CREATED, Json(cat)))
}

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
) -> AR<StatusCode> {
    let res = sqlx::query("UPDATE categories SET name=? WHERE id=?")
        .bind(body.name.trim())
        .bind(&id)
        .execute(&*db)
        .await?;
    Ok(if res.rows_affected() > 0 {
        StatusCode::OK
    } else {
        StatusCode::NOT_FOUND
    })
}

pub async fn delete_category(
    State(db): State<Db>,
    Path(id): Path<String>,
) -> AR<StatusCode> {
    if id == "uncategorized" {
        // Deleting the catch-all purges all its items too.
        sqlx::query("DELETE FROM items WHERE category_id='uncategorized'")
            .execute(&*db)
            .await?;
        let res = sqlx::query("DELETE FROM categories WHERE id='uncategorized'")
            .execute(&*db)
            .await?;
        return Ok(if res.rows_affected() > 0 {
            StatusCode::NO_CONTENT
        } else {
            StatusCode::NOT_FOUND
        });
    }
    // Ensure the catch-all exists, then reassign this category's items to it.
    sqlx::query(
        "INSERT OR IGNORE INTO categories (id, name, kind) \
         VALUES ('uncategorized','Tanpa Kategori','umum')",
    )
    .execute(&*db)
    .await?;
    sqlx::query("UPDATE items SET category_id='uncategorized' WHERE category_id=?")
        .bind(&id)
        .execute(&*db)
        .await?;

    let res = sqlx::query("DELETE FROM categories WHERE id=?")
        .bind(&id)
        .execute(&*db)
        .await?;
    Ok(if res.rows_affected() > 0 {
        StatusCode::NO_CONTENT
    } else {
        StatusCode::NOT_FOUND
    })
}

// --- ITEMS ---

pub async fn list_items(State(db): State<Db>) -> AR<Json<Vec<Item>>> {
    let rows = sqlx::query_as::<_, Item>(
        "SELECT id, name, price, category_id, unit, is_service, pinned \
         FROM items ORDER BY pinned DESC, name",
    )
    .fetch_all(&*db)
    .await?;
    Ok(Json(rows))
}

pub async fn create_item(
    State(db): State<Db>,
    Json(body): Json<CreateItem>,
) -> AR<(StatusCode, Json<Item>)> {
    let item = Item {
        id: uid(),
        name: body.name.trim().to_string(),
        price: body.price,
        category_id: body.category_id,
        unit: body.unit,
        is_service: body.is_service,
        pinned: body.pinned,
    };
    sqlx::query(
        "INSERT INTO items (id, name, price, category_id, unit, is_service, pinned) \
         VALUES (?,?,?,?,?,?,?)",
    )
    .bind(&item.id)
    .bind(&item.name)
    .bind(item.price)
    .bind(&item.category_id)
    .bind(&item.unit)
    .bind(item.is_service)
    .bind(item.pinned)
    .execute(&*db)
    .await?;
    Ok((StatusCode::CREATED, Json(item)))
}

pub async fn update_item(
    State(db): State<Db>,
    Path(id): Path<String>,
    Json(body): Json<CreateItem>,
) -> AR<StatusCode> {
    let res = sqlx::query(
        "UPDATE items SET name=?, price=?, category_id=?, unit=?, is_service=?, pinned=? \
         WHERE id=?",
    )
    .bind(&body.name)
    .bind(body.price)
    .bind(&body.category_id)
    .bind(&body.unit)
    .bind(body.is_service)
    .bind(body.pinned)
    .bind(&id)
    .execute(&*db)
    .await?;
    Ok(if res.rows_affected() > 0 {
        StatusCode::OK
    } else {
        StatusCode::NOT_FOUND
    })
}

pub async fn delete_item(State(db): State<Db>, Path(id): Path<String>) -> AR<StatusCode> {
    let res = sqlx::query("DELETE FROM items WHERE id=?")
        .bind(&id)
        .execute(&*db)
        .await?;
    Ok(if res.rows_affected() > 0 {
        StatusCode::NO_CONTENT
    } else {
        StatusCode::NOT_FOUND
    })
}
