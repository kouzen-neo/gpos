use serde::{Deserialize, Serialize};
use sqlx::FromRow;

#[derive(Debug, Serialize, Deserialize, FromRow)]
pub struct Item {
    pub id: String,
    pub name: String,
    pub price: i64,
    pub category_id: String,
    #[sqlx(rename = "unit")]
    pub unit: String,
    pub is_service: bool,
    pub pinned: bool,
}

#[derive(Debug, Serialize, Deserialize, FromRow)]
pub struct Category {
    pub id: String,
    pub name: String,
    pub kind: String,
}

#[derive(Debug, Serialize, Deserialize, FromRow)]
#[allow(dead_code)]
pub struct OrderLine {
    pub id: String,
    pub order_id: String,
    pub item_id: String,
    pub name: String,
    pub unit: String,
    pub qty: i64,
    pub unit_price: i64,
    pub note: String,
}

#[derive(Debug, Serialize, Deserialize, FromRow)]
pub struct Order {
    pub id: String,
    pub total: i64,
    pub status: String,
    pub payment: String,
    pub note: String,
    pub created_at: String,
}

// --- Request bodies ---
#[derive(Debug, Deserialize)]
pub struct CreateItem {
    pub name: String,
    pub price: i64,
    pub category_id: String,
    #[serde(default = "default_unit")]
    pub unit: String,
    #[serde(default)]
    pub is_service: bool,
    #[serde(default)]
    pub pinned: bool,
}

fn default_unit() -> String {
    "pcs".to_string()
}

#[derive(Debug, Deserialize)]
pub struct CreateCategory {
    pub name: String,
}

#[derive(Debug, Deserialize)]
pub struct CreateOrderLine {
    pub item_id: String,
    pub name: String,
    pub unit: String,
    pub qty: i64,
    pub unit_price: i64,
    #[serde(default)]
    pub note: String,
}

#[derive(Debug, Deserialize)]
pub struct CreateOrder {
    pub lines: Vec<CreateOrderLine>,
    #[serde(default = "default_payment")]
    pub payment: String,
    #[serde(default)]
    pub note: String,
}

fn default_payment() -> String {
    "tunai".to_string()
}
