use sqlx::sqlite::SqlitePool;

// Default categories for a brand-new database.
// Note: "Tanpa Kategori" is NOT seeded here — it is created on demand when a
// category is deleted while still holding items.
const DEFAULT_CATEGORIES: &str = "\
INSERT OR IGNORE INTO categories (id, name, kind) VALUES \
  ('minuman','Minuman','umum'), \
  ('makanan','Makanan','umum'), \
  ('snack','Snack','umum'), \
  ('perlengkapan','Perlengkapan','umum')";

// Sample catalog plus a week of FAKE paid orders. Only loaded into a brand-new
// database when GPOS_SEED_DEMO=1, never in a real shop.
const DEMO: &str = r#"
INSERT OR IGNORE INTO items (id, name, price, category_id, unit, is_service, pinned) VALUES
  ('kpi','Kopi Susu',18000,'minuman','pcs',0,1),
  ('teh','Teh Manis',8000,'minuman','pcs',0,1),
  ('esp','Es Presso',15000,'minuman','pcs',0,0),
  ('air','Air Mineral',4000,'minuman','pcs',0,1),
  ('jus','Jus Buah',12000,'minuman','pcs',0,0),
  ('roti','Roti Bakar',15000,'makanan','pcs',0,1),
  ('nasi','Nasi Goreng',22000,'makanan','pcs',0,1),
  ('mie','Mie Goreng',18000,'makanan','pcs',0,0),
  ('kue','Kue Harian',12000,'makanan','pcs',0,0),
  ('gorengan','Gorengan',5000,'snack','pcs',0,1),
  ('biskuit','Biskuit',8000,'snack','pcs',0,0),
  ('sabun','Sabun Cuci',6000,'perlengkapan','pcs',0,0);

-- A week of paid orders (created_at spread across the last 7 days).
INSERT OR IGNORE INTO orders (id, total, status, created_at) VALUES
  ('o-1', 96000, 'paid', datetime('now','-6 days','+09 hours')),
  ('o-2', 72000, 'paid', datetime('now','-6 days','+13 hours')),
  ('o-3', 54000, 'paid', datetime('now','-5 days','+10 hours')),
  ('o-4', 88000, 'paid', datetime('now','-5 days','+15 hours')),
  ('o-5', 61000, 'paid', datetime('now','-4 days','+09 hours')),
  ('o-6', 103000, 'paid', datetime('now','-4 days','+14 hours')),
  ('o-7', 47000, 'paid', datetime('now','-3 days','+11 hours')),
  ('o-8', 92000, 'paid', datetime('now','-3 days','+16 hours')),
  ('o-9', 68000, 'paid', datetime('now','-2 days','+10 hours')),
  ('o-10', 115000, 'paid', datetime('now','-2 days','+13 hours')),
  ('o-11', 53000, 'paid', datetime('now','-1 days','+09 hours')),
  ('o-12', 99000, 'paid', datetime('now','-1 days','+15 hours')),
  ('o-13', 76000, 'paid', datetime('now','+10 hours')),
  ('o-14', 84000, 'paid', datetime('now','+14 hours'));

INSERT OR IGNORE INTO order_lines (id, order_id, item_id, name, unit, qty, unit_price, note) VALUES
  ('ol-1','o-1','kpi','Kopi Susu','pcs',3,18000,''),
  ('ol-2','o-1','roti','Roti Bakar','pcs',2,15000,''),
  ('ol-3','o-2','teh','Teh Manis','pcs',4,8000,''),
  ('ol-4','o-2','nasi','Nasi Goreng','pcs',4,22000,''),
  ('ol-5','o-3','air','Air Mineral','pcs',6,4000,''),
  ('ol-6','o-3','kue','Kue Harian','pcs',3,12000,''),
  ('ol-7','o-4','esp','Es Presso','pcs',2,15000,''),
  ('ol-8','o-4','mie','Mie Goreng','pcs',4,18000,''),
  ('ol-9','o-5','jus','Jus Buah','pcs',3,12000,''),
  ('ol-10','o-5','gorengan','Gorengan','pcs',5,5000,''),
  ('ol-11','o-6','kpi','Kopi Susu','pcs',4,18000,''),
  ('ol-12','o-6','nasi','Nasi Goreng','pcs',1,22000,''),
  ('ol-13','o-6','roti','Roti Bakar','pcs',2,15000,''),
  ('ol-14','o-7','teh','Teh Manis','pcs',3,8000,''),
  ('ol-15','o-7','mie','Mie Goreng','pcs',3,18000,''),
  ('ol-16','o-8','kpi','Kopi Susu','pcs',3,18000,''),
  ('ol-17','o-8','nasi','Nasi Goreng','pcs',2,22000,''),
  ('ol-18','o-8','gorengan','Gorengan','pcs',4,5000,''),
  ('ol-19','o-9','air','Air Mineral','pcs',8,4000,''),
  ('ol-20','o-9','kue','Kue Harian','pcs',2,12000,''),
  ('ol-21','o-10','esp','Es Presso','pcs',3,15000,''),
  ('ol-22','o-10','roti','Roti Bakar','pcs',3,15000,''),
  ('ol-23','o-10','nasi','Nasi Goreng','pcs',1,22000,''),
  ('ol-24','o-11','teh','Teh Manis','pcs',5,8000,''),
  ('ol-25','o-11','jus','Jus Buah','pcs',1,12000,''),
  ('ol-26','o-12','kpi','Kopi Susu','pcs',3,18000,''),
  ('ol-27','o-12','mie','Mie Goreng','pcs',2,18000,''),
  ('ol-28','o-12','gorengan','Gorengan','pcs',3,5000,''),
  ('ol-29','o-13','roti','Roti Bakar','pcs',2,15000,''),
  ('ol-30','o-13','teh','Teh Manis','pcs',4,8000,''),
  ('ol-31','o-14','nasi','Nasi Goreng','pcs',2,22000,''),
  ('ol-32','o-14','kpi','Kopi Susu','pcs',2,18000,'');
"#;

pub async fn init(path: &str) -> SqlitePool {
    // mode=rwc: create the file if it does not exist, read-write.
    let url = if path.contains("mode=") {
        format!("sqlite://{}", path)
    } else {
        format!("sqlite://{}?mode=rwc", path)
    };
    let pool = SqlitePool::connect(&url)
        .await
        .expect("failed to connect to sqlite");
    let demo = std::env::var("GPOS_SEED_DEMO").is_ok_and(|v| v == "1");
    setup(&pool, demo).await.expect("failed to set up database");
    pool
}

/// Create the schema, upgrade older databases, and fill in the defaults.
/// Defaults go into a brand-new database only, so deleted data stays deleted.
pub async fn setup(pool: &SqlitePool, demo: bool) -> Result<(), sqlx::Error> {
    let tables: i64 =
        sqlx::query_scalar("SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name='items'")
            .fetch_one(pool)
            .await?;
    let is_new = tables == 0;

    sqlx::query(
        r#"
        CREATE TABLE IF NOT EXISTS categories (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            kind TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS items (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            price INTEGER NOT NULL,
            category_id TEXT NOT NULL,
            unit TEXT NOT NULL DEFAULT 'pcs',
            is_service INTEGER NOT NULL DEFAULT 0,
            pinned INTEGER NOT NULL DEFAULT 0,
            FOREIGN KEY (category_id) REFERENCES categories(id)
        );
        CREATE TABLE IF NOT EXISTS orders (
            id TEXT PRIMARY KEY,
            total INTEGER NOT NULL DEFAULT 0,
            status TEXT NOT NULL DEFAULT 'paid',
            payment TEXT NOT NULL DEFAULT 'tunai',
            note TEXT NOT NULL DEFAULT '',
            created_at TEXT NOT NULL,
            paid INTEGER
        );
        CREATE TABLE IF NOT EXISTS order_lines (
            id TEXT PRIMARY KEY,
            order_id TEXT NOT NULL,
            item_id TEXT NOT NULL,
            name TEXT NOT NULL,
            unit TEXT NOT NULL,
            qty INTEGER NOT NULL,
            unit_price INTEGER NOT NULL,
            note TEXT NOT NULL DEFAULT '',
            FOREIGN KEY (order_id) REFERENCES orders(id)
        );
        "#,
    )
    .execute(pool)
    .await?;

    migrate(pool).await?;

    if is_new {
        sqlx::query(DEFAULT_CATEGORIES).execute(pool).await?;
        if demo {
            for stmt in DEMO.split(';').map(str::trim).filter(|s| !s.is_empty()) {
                sqlx::query(stmt).execute(pool).await?;
            }
        }
    }
    Ok(())
}

/// Version 1: cash received per order, no more sample orders, local timestamps.
async fn migrate(pool: &SqlitePool) -> Result<(), sqlx::Error> {
    let version: i64 = sqlx::query_scalar("PRAGMA user_version")
        .fetch_one(pool)
        .await?;
    if version >= 1 {
        return Ok(());
    }

    let mut tx = pool.begin().await?;

    let has_paid: i64 =
        sqlx::query_scalar("SELECT COUNT(*) FROM pragma_table_info('orders') WHERE name='paid'")
            .fetch_one(&mut *tx)
            .await?;
    if has_paid == 0 {
        sqlx::query("ALTER TABLE orders ADD COLUMN paid INTEGER")
            .execute(&mut *tx)
            .await?;
    }

    // Older versions seeded sample orders 'o-1'..'o-14' into every database. They are
    // the only rows written with SQLite's "YYYY-MM-DD HH:MM:SS" format; real orders
    // use RFC 3339 (with a 'T') and UUIDs.
    for i in 1..=14 {
        let id = format!("o-{i}");
        sqlx::query(
            "DELETE FROM order_lines WHERE order_id IN \
             (SELECT id FROM orders WHERE id=? AND created_at NOT LIKE '%T%')",
        )
        .bind(&id)
        .execute(&mut *tx)
        .await?;
        sqlx::query("DELETE FROM orders WHERE id=? AND created_at NOT LIKE '%T%'")
            .bind(&id)
            .execute(&mut *tx)
            .await?;
    }

    // Reports group by the date part of created_at. Rewrite timestamps saved while the
    // server ran in another time zone (UTC in Docker) as the same instant in local time.
    let rows: Vec<(String, String)> = sqlx::query_as("SELECT id, created_at FROM orders")
        .fetch_all(&mut *tx)
        .await?;
    for (id, created_at) in rows {
        let Ok(t) = chrono::DateTime::parse_from_rfc3339(&created_at) else {
            continue;
        };
        let local = t.with_timezone(&chrono::Local);
        if local.offset().local_minus_utc() != t.offset().local_minus_utc() {
            sqlx::query("UPDATE orders SET created_at=? WHERE id=?")
                .bind(local.to_rfc3339())
                .bind(&id)
                .execute(&mut *tx)
                .await?;
        }
    }

    sqlx::query("PRAGMA user_version = 1")
        .execute(&mut *tx)
        .await?;
    tx.commit().await
}
