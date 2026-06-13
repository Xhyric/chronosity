use std::collections::HashSet;
use std::io::Read;
use std::path::{Path, PathBuf};
use std::sync::Arc;

use crate::db::Db;
use crate::error::AppResult;
use crate::sync::versioning;
use crate::util::{now_ms, system_time_to_ns};

/// Owns all index mutations for sync roots. Pure with respect to the UI:
/// it only touches the database, which makes it straightforward to test.
pub struct Indexer {
    pub db: Arc<Db>,
    pub device_id: String,
}

impl Indexer {
    pub fn new(db: Arc<Db>, device_id: String) -> Self {
        Indexer { db, device_id }
    }

    /// Process a debounced batch of changed paths. Returns true if the index
    /// changed (so the caller can decide whether to notify the UI).
    pub fn handle_paths(
        &self,
        id: i64,
        root_path: &str,
        paths: HashSet<PathBuf>,
    ) -> bool {
        let root = Path::new(root_path);
        let excluded = crate::settings::load(&self.db).excluded_globs;
        let mut touched = false;
        for abs in paths {
            let rel = match rel_path(root, &abs) {
                Some(r) if !r.is_empty() => r,
                _ => continue,
            };
            if crate::settings::is_excluded(&rel, &excluded) {
                continue;
            }
            if abs.is_dir() {
                continue;
            }
            if abs.is_file() {
                touched |= self.upsert_file(id, &rel, &abs, false).unwrap_or(false);
            } else {
                touched |= self.mark_deleted(id, &rel).unwrap_or(false);
            }
        }
        touched
    }

    /// Walk the entire root, hashing files and reconciling the index.
    /// Returns true if anything changed.
    pub fn scan_root(&self, id: i64, root_path: &str, baseline: bool) -> bool {
        let root = Path::new(root_path);
        let excluded = crate::settings::load(&self.db).excluded_globs;
        let mut seen: HashSet<String> = HashSet::new();
        let mut touched = false;

        for entry in walkdir::WalkDir::new(root)
            .follow_links(false)
            .into_iter()
            .filter_entry(|e| {
                // Prune excluded directories so we never descend into them.
                match rel_path(root, e.path()) {
                    Some(rel) if !rel.is_empty() => {
                        !crate::settings::is_excluded(&rel, &excluded)
                    }
                    _ => true,
                }
            })
            .filter_map(|e| e.ok())
        {
            if !entry.file_type().is_file() {
                continue;
            }
            let abs = entry.path();
            let rel = match rel_path(root, abs) {
                Some(r) if !r.is_empty() => r,
                _ => continue,
            };
            seen.insert(rel.clone());
            touched |= self.upsert_file(id, &rel, abs, baseline).unwrap_or(false);
        }

        let indexed = self.indexed_paths(id).unwrap_or_default();
        for rel in indexed {
            if !seen.contains(&rel) {
                touched |= self.mark_deleted(id, &rel).unwrap_or(false);
            }
        }

        touched
    }

    fn indexed_paths(&self, id: i64) -> AppResult<Vec<String>> {
        let conn = self.db.conn.lock().unwrap();
        let mut stmt = conn.prepare(
            "SELECT rel_path FROM file_entries
             WHERE sync_root_id = ?1 AND is_dir = 0 AND is_tombstone = 0",
        )?;
        let rows = stmt.query_map([id], |r| r.get::<_, String>(0))?;
        Ok(rows.collect::<Result<_, _>>()?)
    }

    fn upsert_file(
        &self,
        id: i64,
        rel: &str,
        abs: &Path,
        baseline: bool,
    ) -> AppResult<bool> {
        let meta = std::fs::metadata(abs)?;
        let size = meta.len() as i64;
        let mtime_ns = meta.modified().map(system_time_to_ns).unwrap_or(0);
        let hash = hash_file(abs)?;

        let conn = self.db.conn.lock().unwrap();
        let existing: Option<(Option<String>, String, i64)> = conn
            .query_row(
                "SELECT content_hash, version_vector, is_tombstone
                 FROM file_entries WHERE sync_root_id = ?1 AND rel_path = ?2",
                rusqlite::params![id, rel],
                |r| {
                    Ok((
                        r.get::<_, Option<String>>(0)?,
                        r.get::<_, String>(1)?,
                        r.get::<_, i64>(2)?,
                    ))
                },
            )
            .ok();

        let now = now_ms();
        match existing {
            Some((old_hash, _vv, tomb))
                if old_hash.as_deref() == Some(&hash) && tomb == 0 =>
            {
                conn.execute(
                    "UPDATE file_entries SET size = ?3, mtime_ns = ?4
                     WHERE sync_root_id = ?1 AND rel_path = ?2",
                    rusqlite::params![id, rel, size, mtime_ns],
                )?;
                Ok(false)
            }
            Some((_old_hash, vv, _tomb)) => {
                let new_vv = versioning::bump_json(&vv, &self.device_id);
                let status = if baseline { "local" } else { "pending" };
                conn.execute(
                    "UPDATE file_entries
                     SET content_hash = ?3, size = ?4, mtime_ns = ?5,
                         version_vector = ?6, is_tombstone = 0, status = ?7
                     WHERE sync_root_id = ?1 AND rel_path = ?2",
                    rusqlite::params![id, rel, hash, size, mtime_ns, new_vv, status],
                )?;
                self.append_event(&conn, id, "modify", rel, &hash, &new_vv, now)?;
                if !baseline {
                    self.log_activity(&conn, "info", "Local change detected", rel, now)?;
                }
                Ok(true)
            }
            None => {
                let new_vv = versioning::bump_json("{}", &self.device_id);
                let status = if baseline { "local" } else { "pending" };
                conn.execute(
                    "INSERT INTO file_entries
                     (sync_root_id, rel_path, is_dir, content_hash, size, mtime_ns,
                      version_vector, is_tombstone, origin_device, status)
                     VALUES (?1, ?2, 0, ?3, ?4, ?5, ?6, 0, ?7, ?8)",
                    rusqlite::params![
                        id, rel, hash, size, mtime_ns, new_vv, self.device_id, status
                    ],
                )?;
                let kind = if baseline { "index" } else { "create" };
                self.append_event(&conn, id, kind, rel, &hash, &new_vv, now)?;
                if !baseline {
                    self.log_activity(&conn, "info", "New file added", rel, now)?;
                }
                Ok(true)
            }
        }
    }

    fn mark_deleted(&self, id: i64, rel: &str) -> AppResult<bool> {
        let conn = self.db.conn.lock().unwrap();
        let existing: Option<String> = conn
            .query_row(
                "SELECT version_vector FROM file_entries
                 WHERE sync_root_id = ?1 AND rel_path = ?2 AND is_tombstone = 0",
                rusqlite::params![id, rel],
                |r| r.get(0),
            )
            .ok();
        let Some(vv) = existing else {
            return Ok(false);
        };
        let new_vv = versioning::bump_json(&vv, &self.device_id);
        let now = now_ms();
        conn.execute(
            "UPDATE file_entries
             SET is_tombstone = 1, status = 'pending', version_vector = ?3
             WHERE sync_root_id = ?1 AND rel_path = ?2",
            rusqlite::params![id, rel, new_vv],
        )?;
        self.append_event(&conn, id, "delete", rel, "", &new_vv, now)?;
        self.log_activity(&conn, "info", "File deleted locally", rel, now)?;
        Ok(true)
    }

    fn append_event(
        &self,
        conn: &rusqlite::Connection,
        id: i64,
        kind: &str,
        rel: &str,
        hash: &str,
        vv: &str,
        ts: i64,
    ) -> AppResult<()> {
        let hash_opt = if hash.is_empty() { None } else { Some(hash) };
        conn.execute(
            "INSERT INTO sync_events
             (sync_root_id, kind, rel_path, hash, version_vector, ts, device_id)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
            rusqlite::params![id, kind, rel, hash_opt, vv, ts, self.device_id],
        )?;
        Ok(())
    }

    fn log_activity(
        &self,
        conn: &rusqlite::Connection,
        kind: &str,
        message: &str,
        rel: &str,
        ts: i64,
    ) -> AppResult<()> {
        conn.execute(
            "INSERT INTO activity (kind, message, rel_path, ts)
             VALUES (?1, ?2, ?3, ?4)",
            rusqlite::params![kind, message, rel, ts],
        )?;
        Ok(())
    }
}

/// Compute a forward-slash relative path of `abs` under `root`.
pub fn rel_path(root: &Path, abs: &Path) -> Option<String> {
    let stripped = abs.strip_prefix(root).ok()?;
    let mut parts = Vec::new();
    for comp in stripped.components() {
        if let std::path::Component::Normal(s) = comp {
            parts.push(s.to_string_lossy().to_string());
        }
    }
    Some(parts.join("/"))
}

/// Stream a file through BLAKE3 and return the hex digest.
pub fn hash_file(path: &Path) -> AppResult<String> {
    let mut file = std::fs::File::open(path)?;
    let mut hasher = blake3::Hasher::new();
    let mut buf = [0u8; 65536];
    loop {
        let n = file.read(&mut buf)?;
        if n == 0 {
            break;
        }
        hasher.update(&buf[..n]);
    }
    Ok(hasher.finalize().to_hex().to_string())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::db::Db;

    fn temp_dir(tag: &str) -> PathBuf {
        use std::sync::atomic::{AtomicU64, Ordering};
        static COUNTER: AtomicU64 = AtomicU64::new(0);
        let n = COUNTER.fetch_add(1, Ordering::Relaxed);
        let p = std::env::temp_dir().join(format!(
            "chronosity-idx-{}-{}-{}-{}",
            tag,
            std::process::id(),
            now_ms(),
            n
        ));
        std::fs::create_dir_all(&p).unwrap();
        p
    }

    fn setup() -> (Arc<Db>, PathBuf, i64, Indexer) {
        let base = temp_dir("root");
        let db_path = base.join("test.db");
        let db = Arc::new(Db::open(&db_path).unwrap());
        let root = base.join("data");
        std::fs::create_dir_all(&root).unwrap();
        let id = {
            let conn = db.conn.lock().unwrap();
            conn.execute(
                "INSERT INTO sync_roots (path, label) VALUES (?1, 'Test')",
                [root.to_string_lossy().to_string()],
            )
            .unwrap();
            conn.last_insert_rowid()
        };
        let indexer = Indexer::new(db.clone(), "device-a".to_string());
        (db, root, id, indexer)
    }

    fn status_of(db: &Db, id: i64, rel: &str) -> Option<(String, i64)> {
        let conn = db.conn.lock().unwrap();
        conn.query_row(
            "SELECT status, is_tombstone FROM file_entries
             WHERE sync_root_id = ?1 AND rel_path = ?2",
            rusqlite::params![id, rel],
            |r| Ok((r.get::<_, String>(0)?, r.get::<_, i64>(1)?)),
        )
        .ok()
    }

    #[test]
    fn baseline_scan_indexes_files_as_local() {
        let (db, root, id, indexer) = setup();
        std::fs::write(root.join("a.txt"), b"hello").unwrap();
        std::fs::create_dir_all(root.join("sub")).unwrap();
        std::fs::write(root.join("sub/b.txt"), b"world").unwrap();

        assert!(indexer.scan_root(id, root.to_str().unwrap(), true));

        assert_eq!(status_of(&db, id, "a.txt").unwrap().0, "local");
        assert_eq!(status_of(&db, id, "sub/b.txt").unwrap().0, "local");
    }

    #[test]
    fn runtime_change_marks_pending_and_bumps_version() {
        let (db, root, id, indexer) = setup();
        let file = root.join("a.txt");
        std::fs::write(&file, b"v1").unwrap();
        indexer.scan_root(id, root.to_str().unwrap(), true);

        // Modify the file and process it as a runtime (non-baseline) change.
        std::fs::write(&file, b"v2 changed").unwrap();
        let mut set = HashSet::new();
        set.insert(file.clone());
        assert!(indexer.handle_paths(id, root.to_str().unwrap(), set));

        assert_eq!(status_of(&db, id, "a.txt").unwrap().0, "pending");

        let conn = db.conn.lock().unwrap();
        let vv: String = conn
            .query_row(
                "SELECT version_vector FROM file_entries WHERE sync_root_id=?1 AND rel_path='a.txt'",
                [id],
                |r| r.get(0),
            )
            .unwrap();
        let parsed = versioning::parse(&vv);
        assert_eq!(parsed.get("device-a").copied(), Some(2));
    }

    #[test]
    fn deletion_creates_tombstone() {
        let (db, root, id, indexer) = setup();
        let file = root.join("gone.txt");
        std::fs::write(&file, b"bye").unwrap();
        indexer.scan_root(id, root.to_str().unwrap(), true);
        assert_eq!(status_of(&db, id, "gone.txt").unwrap().1, 0);

        std::fs::remove_file(&file).unwrap();
        assert!(indexer.scan_root(id, root.to_str().unwrap(), true));

        let (status, tomb) = status_of(&db, id, "gone.txt").unwrap();
        assert_eq!(tomb, 1);
        assert_eq!(status, "pending");
    }

    #[test]
    fn unchanged_rescan_reports_no_change() {
        let (_db, root, id, indexer) = setup();
        std::fs::write(root.join("a.txt"), b"stable").unwrap();
        indexer.scan_root(id, root.to_str().unwrap(), true);
        // Second identical scan must not report changes.
        assert!(!indexer.scan_root(id, root.to_str().unwrap(), true));
    }
}
