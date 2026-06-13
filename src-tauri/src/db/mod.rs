use std::path::Path;
use std::sync::Mutex;

use rusqlite::Connection;

use crate::error::AppResult;

/// Ordered list of schema migrations. Index + 1 == target `user_version`.
/// Never edit an existing migration once shipped; append a new one instead.
const MIGRATIONS: &[&str] = &[
    // v1 - initial schema (mesh + multi-folder ready)
    r#"
    CREATE TABLE meta (
        key   TEXT PRIMARY KEY,
        value TEXT NOT NULL
    );

    CREATE TABLE devices (
        id         TEXT PRIMARY KEY,
        name       TEXT NOT NULL,
        public_key BLOB,
        address    TEXT,
        last_seen  INTEGER,
        paired_at  INTEGER
    );

    CREATE TABLE sync_roots (
        id      INTEGER PRIMARY KEY AUTOINCREMENT,
        path    TEXT NOT NULL UNIQUE,
        label   TEXT NOT NULL,
        enabled INTEGER NOT NULL DEFAULT 1,
        filters TEXT NOT NULL DEFAULT '[]'
    );

    CREATE TABLE folder_membership (
        sync_root_id INTEGER NOT NULL REFERENCES sync_roots(id) ON DELETE CASCADE,
        device_id    TEXT NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
        PRIMARY KEY (sync_root_id, device_id)
    );

    CREATE TABLE file_entries (
        id             INTEGER PRIMARY KEY AUTOINCREMENT,
        sync_root_id   INTEGER NOT NULL REFERENCES sync_roots(id) ON DELETE CASCADE,
        rel_path       TEXT NOT NULL,
        is_dir         INTEGER NOT NULL DEFAULT 0,
        content_hash   TEXT,
        size           INTEGER NOT NULL DEFAULT 0,
        mtime_ns       INTEGER NOT NULL DEFAULT 0,
        version_vector TEXT NOT NULL DEFAULT '{}',
        is_tombstone   INTEGER NOT NULL DEFAULT 0,
        origin_device  TEXT,
        status         TEXT NOT NULL DEFAULT 'local',
        last_synced    INTEGER,
        UNIQUE (sync_root_id, rel_path)
    );
    CREATE INDEX idx_file_entries_dir
        ON file_entries (sync_root_id, rel_path);

    CREATE TABLE sync_events (
        seq            INTEGER PRIMARY KEY AUTOINCREMENT,
        sync_root_id   INTEGER NOT NULL,
        kind           TEXT NOT NULL,
        rel_path       TEXT NOT NULL,
        hash           TEXT,
        version_vector TEXT NOT NULL DEFAULT '{}',
        ts             INTEGER NOT NULL,
        device_id      TEXT NOT NULL
    );
    CREATE INDEX idx_sync_events_root ON sync_events (sync_root_id, seq);

    CREATE TABLE transfer_queue (
        id           INTEGER PRIMARY KEY AUTOINCREMENT,
        sync_root_id INTEGER NOT NULL,
        rel_path     TEXT NOT NULL,
        direction    TEXT NOT NULL,
        peer_id      TEXT,
        priority     INTEGER NOT NULL DEFAULT 0,
        retries      INTEGER NOT NULL DEFAULT 0,
        state        TEXT NOT NULL DEFAULT 'queued',
        updated_at   INTEGER NOT NULL
    );

    CREATE TABLE conflicts (
        id                INTEGER PRIMARY KEY AUTOINCREMENT,
        sync_root_id      INTEGER NOT NULL,
        original_rel_path TEXT NOT NULL,
        conflict_rel_path TEXT NOT NULL,
        winner_device     TEXT,
        resolved_at       INTEGER NOT NULL
    );

    CREATE TABLE activity (
        id        INTEGER PRIMARY KEY AUTOINCREMENT,
        kind      TEXT NOT NULL,
        message   TEXT NOT NULL,
        rel_path  TEXT,
        peer      TEXT,
        ts        INTEGER NOT NULL
    );
    CREATE INDEX idx_activity_ts ON activity (ts DESC);
    "#,
    // v2 - device trust + certificate fingerprints for pairing
    r#"
    ALTER TABLE devices ADD COLUMN trusted INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE devices ADD COLUMN fingerprint TEXT;
    "#,
    // v3 - shared folder key so peers can match sync roots
    r#"
    ALTER TABLE sync_roots ADD COLUMN folder_key TEXT NOT NULL DEFAULT '';
    UPDATE sync_roots SET folder_key = label WHERE folder_key = '';
    "#,
];

pub struct Db {
    pub conn: Mutex<Connection>,
}

impl Db {
    pub fn open(path: &Path) -> AppResult<Self> {
        let conn = Connection::open(path)?;
        conn.pragma_update(None, "journal_mode", "WAL")?;
        conn.pragma_update(None, "foreign_keys", "ON")?;
        conn.pragma_update(None, "synchronous", "NORMAL")?;
        let db = Db {
            conn: Mutex::new(conn),
        };
        db.migrate()?;
        Ok(db)
    }

    fn migrate(&self) -> AppResult<()> {
        let conn = self.conn.lock().unwrap();
        let current: i64 =
            conn.query_row("PRAGMA user_version", [], |r| r.get(0))?;
        let target = MIGRATIONS.len() as i64;
        for version in current..target {
            let sql = MIGRATIONS[version as usize];
            conn.execute_batch(sql)?;
            // user_version cannot be parameterized.
            conn.pragma_update(None, "user_version", version + 1)?;
        }
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn migrations_apply_and_are_idempotent() {
        let path = std::env::temp_dir().join(format!(
            "chronosity-test-{}-{}.db",
            std::process::id(),
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .unwrap()
                .as_nanos()
        ));

        // First open runs all migrations.
        {
            let db = Db::open(&path).expect("open + migrate");
            let conn = db.conn.lock().unwrap();
            let v: i64 = conn
                .query_row("PRAGMA user_version", [], |r| r.get(0))
                .unwrap();
            assert_eq!(v, MIGRATIONS.len() as i64);

            // Every expected table exists.
            for table in [
                "meta",
                "devices",
                "sync_roots",
                "folder_membership",
                "file_entries",
                "sync_events",
                "transfer_queue",
                "conflicts",
                "activity",
            ] {
                let n: i64 = conn
                    .query_row(
                        "SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name=?1",
                        [table],
                        |r| r.get(0),
                    )
                    .unwrap();
                assert_eq!(n, 1, "missing table: {table}");
            }
        }

        // Re-opening must be a no-op (no error, version unchanged).
        {
            let db = Db::open(&path).expect("reopen");
            let conn = db.conn.lock().unwrap();
            let v: i64 = conn
                .query_row("PRAGMA user_version", [], |r| r.get(0))
                .unwrap();
            assert_eq!(v, MIGRATIONS.len() as i64);
        }

        let _ = std::fs::remove_file(&path);
    }
}
