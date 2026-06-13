use std::fs;
use std::path::PathBuf;
use std::sync::{Arc, OnceLock};

use uuid::Uuid;

use crate::crypto::Identity;
use crate::db::Db;
use crate::error::AppResult;
use crate::network::Mesh;
use crate::sync::Engine;
use crate::util::now_ms;

pub struct AppState {
    pub db: Arc<Db>,
    pub device_id: String,
    pub device_name: String,
    #[allow(dead_code)] // base path for identity + db; kept for future use
    pub data_dir: PathBuf,
    pub identity: Arc<Identity>,
    pub engine: OnceLock<Arc<Engine>>,
    pub mesh: OnceLock<Arc<Mesh>>,
}

impl AppState {
    pub fn init() -> AppResult<Self> {
        let data_dir = data_dir();
        fs::create_dir_all(&data_dir)?;

        let db = Arc::new(Db::open(&data_dir.join("chronosity.db"))?);

        let device_name = hostname();
        let device_id = ensure_identity(&db, &device_name)?;
        let identity = Arc::new(Identity::load_or_create(&data_dir.join("identity"))?);

        Ok(AppState {
            db,
            device_id,
            device_name,
            data_dir,
            identity,
            engine: OnceLock::new(),
            mesh: OnceLock::new(),
        })
    }

    pub fn engine(&self) -> Option<&Arc<Engine>> {
        self.engine.get()
    }

    pub fn mesh(&self) -> Option<&Arc<Mesh>> {
        self.mesh.get()
    }
}

fn data_dir() -> PathBuf {
    dirs::home_dir()
        .unwrap_or_else(|| PathBuf::from("."))
        .join(".chronosity")
}

fn hostname() -> String {
    std::env::var("COMPUTERNAME")
        .or_else(|_| std::env::var("HOSTNAME"))
        .ok()
        .filter(|s| !s.is_empty())
        .unwrap_or_else(|| "This device".to_string())
}

/// Load the persistent device id, generating one on first launch and
/// registering this device in the `devices` table.
fn ensure_identity(db: &Db, name: &str) -> AppResult<String> {
    let conn = db.conn.lock().unwrap();

    let existing: Option<String> = conn
        .query_row(
            "SELECT value FROM meta WHERE key = 'device_id'",
            [],
            |r| r.get(0),
        )
        .ok();

    let id = match existing {
        Some(id) => id,
        None => {
            let id = Uuid::new_v4().to_string();
            conn.execute(
                "INSERT INTO meta (key, value) VALUES ('device_id', ?1)",
                [&id],
            )?;
            id
        }
    };

    conn.execute(
        "INSERT INTO devices (id, name, last_seen, paired_at)
         VALUES (?1, ?2, ?3, ?3)
         ON CONFLICT(id) DO UPDATE SET name = excluded.name, last_seen = excluded.last_seen",
        rusqlite::params![id, name, now_ms()],
    )?;

    Ok(id)
}
