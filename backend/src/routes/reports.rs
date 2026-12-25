use super::{AR, Db};
use axum::{extract::State, Json};
use chrono::Datelike;
use sqlx::Row;

// Dashboard snapshot for today.
// Aggregates today + yesterday sales, payment breakdown, and fetches the top selling item.
pub async fn orders_today(State(db): State<Db>) -> AR<Json<serde_json::Value>> {
    let today = chrono::Local::now().format("%Y-%m-%d").to_string();
    let yesterday = (chrono::Local::now() - chrono::Duration::days(1))
        .format("%Y-%m-%d")
        .to_string();

    let rows = sqlx::query(
        "SELECT substr(created_at,1,10) AS day, SUM(total) AS omzet, COUNT(*) AS cnt \
         FROM orders WHERE substr(created_at,1,10) IN (?,?) \
         GROUP BY day",
    )
    .bind(&today)
    .bind(&yesterday)
    .fetch_all(&*db)
    .await?;

    let mut omzet: i64 = 0;
    let mut count: i64 = 0;
    let mut omzet_yesterday: i64 = 0;
    for r in &rows {
        let day: String = r.get("day");
        if day == today {
            omzet = r.get("omzet");
            count = r.get("cnt");
        } else {
            omzet_yesterday = r.get("omzet");
        }
    }

    let top: Option<String> = sqlx::query(
        "SELECT ol.name AS name, SUM(ol.qty) AS q \
         FROM order_lines ol \
         JOIN orders o ON o.id = ol.order_id \
         WHERE substr(o.created_at,1,10) = ? \
         GROUP BY ol.name ORDER BY q DESC LIMIT 1",
    )
    .bind(&today)
    .fetch_optional(&*db)
    .await?
    .map(|r| r.get::<String, _>("name"));

    let pay_rows = sqlx::query(
        "SELECT payment, SUM(total) AS sum \
         FROM orders WHERE substr(created_at,1,10) = ? \
         GROUP BY payment",
    )
    .bind(&today)
    .fetch_all(&*db)
    .await?;

    let mut payments = serde_json::Map::new();
    payments.insert("tunai".into(), serde_json::json!(0));
    payments.insert("qris".into(), serde_json::json!(0));
    payments.insert("transfer".into(), serde_json::json!(0));

    for r in &pay_rows {
        let p: String = r.get("payment");
        let s: i64 = r.get("sum");
        payments.insert(p, serde_json::json!(s));
    }

    Ok(Json(serde_json::json!({
        "omzet": omzet,
        "count": count,
        "omzet_yesterday": omzet_yesterday,
        "top_item": top.unwrap_or_else(|| "-".into()),
        "payments": payments,
    })))
}

pub async fn daily_report(State(db): State<Db>) -> AR<Json<Vec<serde_json::Value>>> {
    // Last 7 days, one row per day: date, weekday label, total omzet, order count.
    let since = (chrono::Local::now() - chrono::Duration::days(6))
        .format("%Y-%m-%d")
        .to_string();
    let rows = sqlx::query(
        "SELECT substr(created_at,1,10) AS day, SUM(total) AS total, COUNT(*) AS cnt \
         FROM orders WHERE substr(created_at,1,10) >= ? \
         GROUP BY day ORDER BY day ASC",
    )
    .bind(&since)
    .fetch_all(&*db)
    .await?;

    let hari = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
    let out: Vec<serde_json::Value> = rows
        .into_iter()
        .map(|r| {
            let day: String = r.get("day");
            let total: i64 = r.get("total");
            let cnt: i64 = r.get("cnt");
            let parsed = chrono::NaiveDate::parse_from_str(&day, "%Y-%m-%d")
                .unwrap_or_default();
            let wd = hari[parsed.weekday().num_days_from_sunday() as usize];
            serde_json::json!({ "date": day, "hari": wd, "omzet": total, "count": cnt })
        })
        .collect();
    Ok(Json(out))
}
