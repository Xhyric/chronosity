use std::collections::HashMap;
use std::path::Path;
use std::sync::Arc;

use crate::db::Db;
use crate::error::{AppError, AppResult};
use crate::sync::protocol::ManifestEntry;
use crate::sync::versioning::{self, Causality};
use crate::util::{now_ms, system_time_to_ns};

/// A single reconciliation action decided by [`SyncCore::plan`].
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Action {
    /// Remote has a newer/new file we must fetch and write locally.
    Pull(ManifestEntry),
    /// Remote deleted a file that is newer than our copy.
    PullDelete(ManifestEntry),
    /// We have a newer/new file the peer must receive.
    Push(String),
    /// We deleted a file the peer still has.
    PushDelete(String),
    /// Concurrent edit; remote wins by last-writer-wins.
    ConflictRemoteWins(ManifestEntry),
    /// Concurrent edit; local wins by last-writer-wins.
    ConflictLocalWins(ManifestEntry),
}

/// Owns the database-and-filesystem reconciliation logic for a folder. Pure
/// with respect to the network: transfers are supplied by the caller, which
/// makes the conflict logic straightforward to unit test.
pub struct SyncCore {
    pub db: Arc<Db>,
    pub device_id: String,
}

impl SyncCore {
    pub fn new(db: Arc<Db>, device_id: String) -> Self {
        SyncCore { db, device_id }
    }

    /// Build the manifest for a folder from the local index.
    pub fn manifest(&self, root_id: i64) -> AppResult<Vec<ManifestEntry>> {
        let conn = self.db.conn.lock().unwrap();
        let mut stmt = conn.prepare(
            "SELECT rel_path, content_hash, size, mtime_ns, version_vector, is_tombstone
             FROM file_entries WHERE sync_root_id = ?1 AND is_dir = 0",
        )?;
        let rows = stmt.query_map([root_id], |r| {
            Ok(ManifestEntry {
                rel_path: r.get(0)?,
                hash: r.get(1)?,
                size: r.get(2)?,
                mtime_ns: r.get(3)?,
                version_vector: r.get(4)?,
                is_tombstone: r.get::<_, i64>(5)? != 0,
            })
        })?;
        Ok(rows.collect::<Result<_, _>>()?)
    }

    pub fn manifest_map(&self, root_id: i64) -> AppResult<HashMap<String, ManifestEntry>> {
        Ok(self
            .manifest(root_id)?
            .into_iter()
            .map(|e| (e.rel_path.clone(), e))
            .collect())
    }

    /// Decide the set of actions to reconcile our local state with `remote`.
    /// `peer_id` is used only to break last-writer-wins ties deterministically.
    pub fn plan(
        &self,
        local: &HashMap<String, ManifestEntry>,
        remote: &[ManifestEntry],
        peer_id: &str,
    ) -> Vec<Action> {
        let mut actions = Vec::new();
        let remote_map: HashMap<&str, &ManifestEntry> =
            remote.iter().map(|e| (e.rel_path.as_str(), e)).collect();

        for r in remote {
            match local.get(&r.rel_path) {
                None => {
                    if r.is_tombstone {
                        actions.push(Action::PullDelete(r.clone()));
                    } else {
                        actions.push(Action::Pull(r.clone()));
                    }
                }
                Some(l) => {
                    let lvv = versioning::parse(&l.version_vector);
                    let rvv = versioning::parse(&r.version_vector);
                    match versioning::compare(&lvv, &rvv) {
                        Causality::Equal => {}
                        Causality::Descendant => {
                            // local newer
                            if l.is_tombstone {
                                actions.push(Action::PushDelete(l.rel_path.clone()));
                            } else {
                                actions.push(Action::Push(l.rel_path.clone()));
                            }
                        }
                        Causality::Ancestor => {
                            // remote newer
                            if r.is_tombstone {
                                actions.push(Action::PullDelete(r.clone()));
                            } else {
                                actions.push(Action::Pull(r.clone()));
                            }
                        }
                        Causality::Concurrent => {
                            if l.is_tombstone && r.is_tombstone {
                                // both deleted; merge handled on pull-delete
                                actions.push(Action::PullDelete(r.clone()));
                            } else if remote_wins(l, r, &self.device_id, peer_id) {
                                actions.push(Action::ConflictRemoteWins(r.clone()));
                            } else {
                                actions.push(Action::ConflictLocalWins(r.clone()));
                            }
                        }
                    }
                }
            }
        }

        // Local entries the remote has never seen.
        for (rel, l) in local {
            if !remote_map.contains_key(rel.as_str()) && !l.is_tombstone {
                actions.push(Action::Push(rel.clone()));
            }
        }

        actions
    }

    // ----- apply primitives ------------------------------------------------

    /// Write a peer-sourced file locally and mark it synced.
    pub fn write_synced(
        &self,
        root_id: i64,
        root_path: &str,
        source: &ManifestEntry,
        bytes: &[u8],
    ) -> AppResult<()> {
        if let Some(expected) = &source.hash {
            let actual = blake3::hash(bytes).to_hex().to_string();
            if &actual != expected {
                return Err(AppError::msg("hash mismatch on received file"));
            }
        }
        let abs = crate::util::resolve_within(Path::new(root_path), &source.rel_path)?;
        if let Some(parent) = abs.parent() {
            std::fs::create_dir_all(parent)?;
        }
        std::fs::write(&abs, bytes)?;
        let mtime_ns = std::fs::metadata(&abs)
            .and_then(|m| m.modified())
            .map(system_time_to_ns)
            .unwrap_or(source.mtime_ns);

        let merged = self.merged_vv(root_id, &source.rel_path, &source.version_vector);
        self.upsert_synced(
            root_id,
            &source.rel_path,
            source.hash.as_deref(),
            bytes.len() as i64,
            mtime_ns,
            &merged,
            false,
        )
    }

    /// Apply a remote deletion (tombstone) locally.
    pub fn apply_delete(
        &self,
        root_id: i64,
        root_path: &str,
        source: &ManifestEntry,
    ) -> AppResult<()> {
        let abs = crate::util::resolve_within(Path::new(root_path), &source.rel_path)?;
        if abs.exists() {
            let _ = std::fs::remove_file(&abs);
        }
        let merged = self.merged_vv(root_id, &source.rel_path, &source.version_vector);
        self.upsert_synced(root_id, &source.rel_path, None, 0, 0, &merged, true)
    }

    /// Resolve a concurrent conflict where the remote version wins.
    pub fn conflict_remote_wins(
        &self,
        root_id: i64,
        root_path: &str,
        remote: &ManifestEntry,
        remote_bytes: Option<&[u8]>,
        peer_id: &str,
    ) -> AppResult<()> {
        let abs = crate::util::resolve_within(Path::new(root_path), &remote.rel_path)?;
        // Preserve our (losing) copy alongside.
        if abs.is_file() {
            if let Ok(local_bytes) = std::fs::read(&abs) {
                self.save_conflict_copy(root_path, &remote.rel_path, &local_bytes)?;
            }
        }
        if remote.is_tombstone {
            self.apply_delete(root_id, root_path, remote)?;
        } else {
            let bytes = remote_bytes.ok_or_else(|| AppError::msg("missing remote bytes"))?;
            self.write_synced(root_id, root_path, remote, bytes)?;
        }
        self.record_conflict(root_id, &remote.rel_path, peer_id)?;
        Ok(())
    }

    /// Resolve a concurrent conflict where the local version wins.
    pub fn conflict_local_wins(
        &self,
        root_id: i64,
        root_path: &str,
        remote: &ManifestEntry,
        remote_bytes: Option<&[u8]>,
    ) -> AppResult<()> {
        // Preserve the remote (losing) copy alongside our canonical file.
        if !remote.is_tombstone {
            if let Some(bytes) = remote_bytes {
                self.save_conflict_copy(root_path, &remote.rel_path, bytes)?;
            }
        }
        // Keep local content; advance the vector so the next round converges.
        let merged = self.merged_vv(root_id, &remote.rel_path, &remote.version_vector);
        let conn = self.db.conn.lock().unwrap();
        conn.execute(
            "UPDATE file_entries SET version_vector = ?3, status = 'synced'
             WHERE sync_root_id = ?1 AND rel_path = ?2",
            rusqlite::params![root_id, remote.rel_path, merged],
        )?;
        drop(conn);
        self.record_conflict(root_id, &remote.rel_path, &self.device_id)?;
        Ok(())
    }

    pub fn read_local_file(&self, root_path: &str, rel: &str) -> AppResult<Vec<u8>> {
        let abs = crate::util::resolve_within(Path::new(root_path), rel)?;
        Ok(std::fs::read(abs)?)
    }

    // ----- helpers ---------------------------------------------------------

    fn merged_vv(&self, root_id: i64, rel: &str, remote_vv: &str) -> String {
        let conn = self.db.conn.lock().unwrap();
        let local_vv: String = conn
            .query_row(
                "SELECT version_vector FROM file_entries
                 WHERE sync_root_id = ?1 AND rel_path = ?2",
                rusqlite::params![root_id, rel],
                |r| r.get(0),
            )
            .unwrap_or_else(|_| "{}".to_string());
        let merged = versioning::merge(
            &versioning::parse(&local_vv),
            &versioning::parse(remote_vv),
        );
        versioning::to_json(&merged)
    }

    #[allow(clippy::too_many_arguments)]
    fn upsert_synced(
        &self,
        root_id: i64,
        rel: &str,
        hash: Option<&str>,
        size: i64,
        mtime_ns: i64,
        vv: &str,
        tombstone: bool,
    ) -> AppResult<()> {
        let conn = self.db.conn.lock().unwrap();
        conn.execute(
            "INSERT INTO file_entries
             (sync_root_id, rel_path, is_dir, content_hash, size, mtime_ns,
              version_vector, is_tombstone, origin_device, status)
             VALUES (?1, ?2, 0, ?3, ?4, ?5, ?6, ?7, ?8, 'synced')
             ON CONFLICT(sync_root_id, rel_path) DO UPDATE SET
                content_hash = excluded.content_hash,
                size = excluded.size,
                mtime_ns = excluded.mtime_ns,
                version_vector = excluded.version_vector,
                is_tombstone = excluded.is_tombstone,
                status = 'synced'",
            rusqlite::params![
                root_id,
                rel,
                hash,
                size,
                mtime_ns,
                vv,
                tombstone as i64,
                self.device_id
            ],
        )?;
        Ok(())
    }

    fn save_conflict_copy(
        &self,
        root_path: &str,
        rel: &str,
        bytes: &[u8],
    ) -> AppResult<String> {
        let conflict_rel = format!("{rel}.conflict");
        let abs = crate::util::resolve_within(Path::new(root_path), &conflict_rel)?;
        if let Some(parent) = abs.parent() {
            std::fs::create_dir_all(parent)?;
        }
        std::fs::write(&abs, bytes)?;
        Ok(conflict_rel)
    }

    fn record_conflict(&self, root_id: i64, rel: &str, winner: &str) -> AppResult<()> {
        let conflict_rel = format!("{rel}.conflict");
        let conn = self.db.conn.lock().unwrap();
        conn.execute(
            "INSERT INTO conflicts
             (sync_root_id, original_rel_path, conflict_rel_path, winner_device, resolved_at)
             VALUES (?1, ?2, ?3, ?4, ?5)",
            rusqlite::params![root_id, rel, conflict_rel, winner, now_ms()],
        )?;
        conn.execute(
            "INSERT INTO activity (kind, message, rel_path, ts)
             VALUES ('conflict', 'Conflict resolved (kept newest, saved .conflict copy)', ?1, ?2)",
            rusqlite::params![rel, now_ms()],
        )?;
        Ok(())
    }
}

/// Last-writer-wins: newest mtime, ties broken by the larger device id.
fn remote_wins(l: &ManifestEntry, r: &ManifestEntry, self_id: &str, peer_id: &str) -> bool {
    if r.mtime_ns != l.mtime_ns {
        r.mtime_ns > l.mtime_ns
    } else {
        peer_id > self_id
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::path::PathBuf;
    use std::sync::atomic::{AtomicU64, Ordering};

    struct Device {
        db: Arc<Db>,
        root: PathBuf,
        root_id: i64,
        core: SyncCore,
        id: String,
    }

    fn make_device(id: &str) -> Device {
        static COUNTER: AtomicU64 = AtomicU64::new(0);
        let n = COUNTER.fetch_add(1, Ordering::Relaxed);
        let base = std::env::temp_dir().join(format!(
            "chronosity-rep-{}-{}-{}",
            id,
            std::process::id(),
            n
        ));
        std::fs::create_dir_all(&base).unwrap();
        let db = Arc::new(Db::open(&base.join("db.sqlite")).unwrap());
        let root = base.join("data");
        std::fs::create_dir_all(&root).unwrap();
        let root_id = {
            let conn = db.conn.lock().unwrap();
            conn.execute(
                "INSERT INTO sync_roots (path, label, folder_key) VALUES (?1, 'Docs', 'Docs')",
                [root.to_string_lossy().to_string()],
            )
            .unwrap();
            conn.last_insert_rowid()
        };
        let core = SyncCore::new(db.clone(), id.to_string());
        Device {
            db,
            root,
            root_id,
            core,
            id: id.to_string(),
        }
    }

    /// Insert a file on disk and a matching index row with an explicit vector.
    fn put_file(d: &Device, rel: &str, content: &[u8], vv: &str, mtime_ns: i64) {
        let abs = d.root.join(rel);
        std::fs::create_dir_all(abs.parent().unwrap()).unwrap();
        std::fs::write(&abs, content).unwrap();
        let hash = blake3::hash(content).to_hex().to_string();
        let conn = d.db.conn.lock().unwrap();
        conn.execute(
            "INSERT INTO file_entries
             (sync_root_id, rel_path, is_dir, content_hash, size, mtime_ns,
              version_vector, is_tombstone, status)
             VALUES (?1, ?2, 0, ?3, ?4, ?5, ?6, 0, 'local')
             ON CONFLICT(sync_root_id, rel_path) DO UPDATE SET
                content_hash=excluded.content_hash, size=excluded.size,
                mtime_ns=excluded.mtime_ns, version_vector=excluded.version_vector,
                is_tombstone=0",
            rusqlite::params![
                d.root_id, rel, hash, content.len() as i64, mtime_ns, vv
            ],
        )
        .unwrap();
    }

    fn read(d: &Device, rel: &str) -> Option<Vec<u8>> {
        std::fs::read(d.root.join(rel)).ok()
    }

    /// One reconciliation round driven by `initiator` against `responder`,
    /// mirroring the single-initiator network protocol.
    fn sync_round(initiator: &Device, responder: &Device) {
        let local = initiator.core.manifest_map(initiator.root_id).unwrap();
        let remote = responder.core.manifest(responder.root_id).unwrap();
        let actions = initiator.core.plan(&local, &remote, &responder.id);

        let local_path = initiator.root.to_string_lossy().to_string();
        let remote_path = responder.root.to_string_lossy().to_string();

        for action in actions {
            match action {
                Action::Pull(r) => {
                    let bytes = read(responder, &r.rel_path).unwrap_or_default();
                    initiator
                        .core
                        .write_synced(initiator.root_id, &local_path, &r, &bytes)
                        .unwrap();
                }
                Action::PullDelete(r) => {
                    initiator
                        .core
                        .apply_delete(initiator.root_id, &local_path, &r)
                        .unwrap();
                }
                Action::Push(rel) => {
                    let entry = local.get(&rel).unwrap().clone();
                    let bytes = read(initiator, &rel).unwrap_or_default();
                    responder
                        .core
                        .write_synced(responder.root_id, &remote_path, &entry, &bytes)
                        .unwrap();
                }
                Action::PushDelete(rel) => {
                    let entry = local.get(&rel).unwrap().clone();
                    responder
                        .core
                        .apply_delete(responder.root_id, &remote_path, &entry)
                        .unwrap();
                }
                Action::ConflictRemoteWins(r) => {
                    let bytes = if r.is_tombstone {
                        None
                    } else {
                        read(responder, &r.rel_path)
                    };
                    initiator
                        .core
                        .conflict_remote_wins(
                            initiator.root_id,
                            &local_path,
                            &r,
                            bytes.as_deref(),
                            &responder.id,
                        )
                        .unwrap();
                }
                Action::ConflictLocalWins(r) => {
                    let bytes = if r.is_tombstone {
                        None
                    } else {
                        read(responder, &r.rel_path)
                    };
                    initiator
                        .core
                        .conflict_local_wins(
                            initiator.root_id,
                            &local_path,
                            &r,
                            bytes.as_deref(),
                        )
                        .unwrap();
                }
            }
        }
    }

    #[test]
    fn plan_pulls_new_remote_and_pushes_new_local() {
        let a = make_device("A");
        let b = make_device("B");
        put_file(&a, "only_a.txt", b"a", "{\"A\":1}", 100);
        put_file(&b, "only_b.txt", b"b", "{\"B\":1}", 100);

        let local = a.core.manifest_map(a.root_id).unwrap();
        let remote = b.core.manifest(b.root_id).unwrap();
        let actions = a.core.plan(&local, &remote, &b.id);

        assert!(actions.contains(&Action::Pull(ManifestEntry {
            rel_path: "only_b.txt".into(),
            hash: Some(blake3::hash(b"b").to_hex().to_string()),
            size: 1,
            mtime_ns: 100,
            version_vector: "{\"B\":1}".into(),
            is_tombstone: false,
        })));
        assert!(actions.contains(&Action::Push("only_a.txt".into())));
    }

    #[test]
    fn one_way_propagation_converges() {
        let a = make_device("A");
        let b = make_device("B");
        put_file(&a, "doc.txt", b"hello", "{\"A\":1}", 100);

        sync_round(&a, &b);

        assert_eq!(read(&b, "doc.txt").as_deref(), Some(&b"hello"[..]));
        let bm = b.core.manifest_map(b.root_id).unwrap();
        assert_eq!(bm["doc.txt"].hash, Some(blake3::hash(b"hello").to_hex().to_string()));
    }

    #[test]
    fn concurrent_edit_keeps_newest_and_saves_conflict() {
        let a = make_device("A");
        let b = make_device("B");
        // Both started from a common version then edited concurrently.
        // B has the newer mtime, so B's content must win.
        put_file(&a, "doc.txt", b"alpha-from-A", "{\"A\":2}", 100);
        put_file(&b, "doc.txt", b"beta-from-B", "{\"A\":1,\"B\":1}", 200);

        // A initiates against B.
        sync_round(&a, &b);

        // Newest (B) wins as the canonical file on A.
        assert_eq!(read(&a, "doc.txt").as_deref(), Some(&b"beta-from-B"[..]));
        // A's losing copy is preserved.
        assert_eq!(
            read(&a, "doc.txt.conflict").as_deref(),
            Some(&b"alpha-from-A"[..])
        );

        // A conflict was recorded.
        let conn = a.db.conn.lock().unwrap();
        let n: i64 = conn
            .query_row("SELECT COUNT(*) FROM conflicts", [], |r| r.get(0))
            .unwrap();
        assert_eq!(n, 1);
    }

    #[test]
    fn remote_deletion_removes_local_file() {
        let a = make_device("A");
        let b = make_device("B");
        // A has a live file; B has the same path tombstoned and strictly newer.
        put_file(&a, "gone.txt", b"data", "{\"A\":1}", 100);
        {
            let conn = b.db.conn.lock().unwrap();
            conn.execute(
                "INSERT INTO file_entries
                 (sync_root_id, rel_path, is_dir, content_hash, size, mtime_ns,
                  version_vector, is_tombstone, status)
                 VALUES (?1, 'gone.txt', 0, NULL, 0, 0, '{\"A\":1,\"B\":1}', 1, 'synced')",
                [b.root_id],
            )
            .unwrap();
        }

        sync_round(&a, &b);

        assert!(read(&a, "gone.txt").is_none());
        let am = a.core.manifest_map(a.root_id).unwrap();
        assert!(am["gone.txt"].is_tombstone);
    }
}
