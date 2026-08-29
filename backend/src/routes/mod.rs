pub mod items;
pub mod orders;
pub mod reports;

use axum::{
    http::StatusCode,
    response::{IntoResponse, Response},
    Json,
};
use serde_json::json;
use sqlx::SqlitePool;
use std::sync::Arc;
use uuid::Uuid;

pub type Db = Arc<SqlitePool>;

pub enum AppError {
    Db(sqlx::Error),
    Conflict,
    BadRequest(String),
    NotFound,
}

impl IntoResponse for AppError {
    fn into_response(self) -> Response {
        match self {
            AppError::Db(e) => {
                tracing::error!("db: {e}");
                StatusCode::INTERNAL_SERVER_ERROR.into_response()
            }
            AppError::Conflict => StatusCode::CONFLICT.into_response(),
            AppError::NotFound => StatusCode::NOT_FOUND.into_response(),
            AppError::BadRequest(msg) => (
                StatusCode::BAD_REQUEST,
                Json(json!({ "error": msg })),
            )
                .into_response(),
        }
    }
}

impl From<sqlx::Error> for AppError {
    fn from(e: sqlx::Error) -> Self {
        Self::Db(e)
    }
}

pub type AR<T> = Result<T, AppError>;

pub fn uid() -> String {
    Uuid::new_v4().to_string()
}
