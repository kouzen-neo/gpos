mod db;
mod models;
mod routes;
#[cfg(test)]
mod tests;

use axum::{
    routing::{get, post, put},
    Router,
};
use db::init;
use routes::Db;
use std::net::SocketAddr;
use tower_http::cors::{Any, CorsLayer};

#[tokio::main]
async fn main() {
    tracing_subscriber::fmt::init();

    let db_path = std::env::var("DATABASE_PATH").unwrap_or_else(|_| "gpos.db".to_string());
    let pool = init(&db_path).await;
    let db: Db = std::sync::Arc::new(pool);

    // CORS: allow the frontend origin(s). Update the allowed origin when deploying.
    let cors = CorsLayer::new()
        .allow_origin(Any)
        .allow_methods(Any)
        .allow_headers(Any);

    let app = Router::new()
        .route(
            "/items",
            get(routes::items::list_items).post(routes::items::create_item),
        )
        .route(
            "/items/:id",
            put(routes::items::update_item).delete(routes::items::delete_item),
        )
        .route(
            "/categories",
            get(routes::items::list_categories).post(routes::items::create_category),
        )
        .route(
            "/categories/:id",
            put(routes::items::update_category).delete(routes::items::delete_category),
        )
        .route(
            "/orders",
            post(routes::orders::create_order).get(routes::orders::list_orders),
        )
        .route("/orders/:id", get(routes::orders::get_order))
        .route("/orders/today", get(routes::reports::orders_today))
        .route("/reports/daily", get(routes::reports::daily_report))
        .layer(cors)
        .with_state(db);

    let port = std::env::var("PORT")
        .ok()
        .and_then(|p| p.parse().ok())
        .unwrap_or(8080);
    let addr = SocketAddr::from(([0, 0, 0, 0], port));
    tracing::info!("gPOS backend listening on http://{}", addr);
    let listener = tokio::net::TcpListener::bind(addr).await.unwrap();
    axum::serve(listener, app).await.unwrap();
}
