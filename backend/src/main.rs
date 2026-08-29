mod db;
mod models;
mod routes;

use axum::{
    routing::{get, post, put, delete},
    Router,
};
use db::init;
use routes::Db;
use std::net::SocketAddr;
use tower_http::cors::{Any, CorsLayer};

#[tokio::main]
async fn main() {
    tracing_subscriber::fmt::init();

    let db_path = "gpos.db";
    let pool = init(db_path).await;
    let db: Db = std::sync::Arc::new(pool);

    // CORS: allow the frontend origin(s). Update the allowed origin when deploying.
    let cors = CorsLayer::new()
        .allow_origin(Any)
        .allow_methods(Any)
        .allow_headers(Any);

    let app = Router::new()
        .route("/items", get(routes::list_items).post(routes::create_item))
        .route(
            "/items/:id",
            put(routes::update_item).delete(routes::delete_item),
        )
        .route(
            "/categories",
            get(routes::list_categories).post(routes::create_category),
        )
        .route(
            "/categories/:id",
            put(routes::update_category).delete(routes::delete_category),
        )
        .route("/orders", post(routes::create_order).get(routes::list_orders))
        .route("/orders/today", get(routes::orders_today))
        .route("/reports/daily", get(routes::daily_report))
        .layer(cors)
        .with_state(db);

    let addr = SocketAddr::from(([0, 0, 0, 0], 8080));
    tracing::info!("gPOS backend listening on http://{}", addr);
    let listener = tokio::net::TcpListener::bind(addr).await.unwrap();
    axum::serve(listener, app).await.unwrap();
}
