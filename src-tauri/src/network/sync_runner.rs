use std::collections::HashMap;
use std::sync::Arc;
use std::time::Duration;

use crate::db::Db;
use crate::error::{AppError, AppResult};
use crate::sync::protocol::{ManifestEntry, Msg, CHUNK};
use crate::sync::replicate::{Action, SyncCore};
use crate::network::session::Session;

const ROUND_INTERVAL: Duration = Duration::from_secs(4);

/// Called whenever a sync round mutates local state, so the UI can refresh.
pub type NotifyFn = Arc<dyn Fn() + Send + Sync>;

/// Drives the sync protocol over an established session. The initiator side
/// runs reconciliation rounds; the responder side serves requests.
pub struct SyncRunner {
    core: SyncCore,
    db: Arc<Db>,
    notify: NotifyFn,
}

struct Folder {
    id: i64,
    path: String,
}

impl SyncRunner {
    pub fn new(db: Arc<Db>, device_id: String, notify: NotifyFn) -> Arc<Self> {
        Arc::new(SyncRunner {
            core: SyncCore::new(Arc::clone(&db), device_id),
            db,
            notify,
        })
    }

    /// Folders shared with `peer_id`. A folder with no explicit membership
    /// rows is shared with every trusted peer; otherwise only listed devices.
    fn local_folders(&self, peer_id: &str) -> HashMap<String, Folder> {
        let conn = self.db.conn.lock().unwrap();
        let mut map = HashMap::new();
        if let Ok(mut stmt) =
            conn.prepare("SELECT id, path, folder_key FROM sync_roots WHERE enabled = 1")
        {
            if let Ok(rows) = stmt.query_map([], |r| {
                Ok((
                    r.get::<_, i64>(0)?,
                    r.get::<_, String>(1)?,
                    r.get::<_, String>(2)?,
                ))
            }) {
                for (id, path, key) in rows.flatten() {
                    let member_count: i64 = conn
                        .query_row(
                            "SELECT COUNT(*) FROM folder_membership WHERE sync_root_id = ?1",
                            [id],
                            |r| r.get(0),
                        )
                        .unwrap_or(0);
                    if member_count > 0 {
                        let is_member: i64 = conn
                            .query_row(
                                "SELECT COUNT(*) FROM folder_membership
                                 WHERE sync_root_id = ?1 AND device_id = ?2",
                                rusqlite::params![id, peer_id],
                                |r| r.get(0),
                            )
                            .unwrap_or(0);
                        if is_member == 0 {
                            continue;
                        }
                    }
                    map.insert(key, Folder { id, path });
                }
            }
        }
        map
    }

    // ----- initiator -------------------------------------------------------

    pub fn run_initiator(&self, session: &mut Session) {
        let peer_id = session.peer_id.clone();
        loop {
            if let Err(_e) = self.round(session, &peer_id) {
                break; // connection lost; the mesh will reconnect
            }
            std::thread::sleep(ROUND_INTERVAL);
        }
    }

    pub(crate) fn round(&self, session: &mut Session, peer_id: &str) -> AppResult<()> {
        send_msg(session, &Msg::GetFolders)?;
        let peer_keys = match recv_msg(session)? {
            Msg::Folders { keys } => keys,
            _ => return Err(AppError::msg("expected Folders")),
        };

        let local_folders = self.local_folders(peer_id);
        let mut changed = false;

        for key in peer_keys {
            let Some(folder) = local_folders.get(&key) else {
                continue;
            };
            send_msg(session, &Msg::GetManifest { key: key.clone() })?;
            let remote = match recv_msg(session)? {
                Msg::Manifest { entries, .. } => entries,
                _ => return Err(AppError::msg("expected Manifest")),
            };

            let local = self.core.manifest_map(folder.id)?;
            let actions = self.core.plan(&local, &remote, peer_id);
            if !actions.is_empty() {
                changed = true;
            }

            for action in actions {
                self.apply_action(session, folder, &key, &local, action, peer_id)?;
            }
        }

        if changed {
            (self.notify)();
        }
        Ok(())
    }

    fn apply_action(
        &self,
        session: &mut Session,
        folder: &Folder,
        key: &str,
        local: &HashMap<String, ManifestEntry>,
        action: Action,
        peer_id: &str,
    ) -> AppResult<()> {
        match action {
            Action::Pull(r) => {
                if let Some(bytes) = self.fetch_file(session, key, &r.rel_path)? {
                    self.core.write_synced(folder.id, &folder.path, &r, &bytes)?;
                    self.log_transfer("Received file", &r.rel_path);
                }
            }
            Action::PullDelete(r) => {
                self.core.apply_delete(folder.id, &folder.path, &r)?;
                self.log_transfer("Applied remote deletion", &r.rel_path);
            }
            Action::Push(rel) => {
                let entry = local
                    .get(&rel)
                    .cloned()
                    .ok_or_else(|| AppError::msg("missing local entry"))?;
                let bytes = self.core.read_local_file(&folder.path, &rel).unwrap_or_default();
                self.push_file(session, key, &entry, &bytes)?;
                self.log_transfer("Sent file", &rel);
            }
            Action::PushDelete(rel) => {
                let entry = local
                    .get(&rel)
                    .cloned()
                    .ok_or_else(|| AppError::msg("missing local entry"))?;
                self.push_file(session, key, &entry, &[])?;
                self.log_transfer("Sent deletion", &rel);
            }
            Action::ConflictRemoteWins(r) => {
                let bytes = if r.is_tombstone {
                    None
                } else {
                    self.fetch_file(session, key, &r.rel_path)?
                };
                self.core.conflict_remote_wins(
                    folder.id,
                    &folder.path,
                    &r,
                    bytes.as_deref(),
                    peer_id,
                )?;
            }
            Action::ConflictLocalWins(r) => {
                let bytes = if r.is_tombstone {
                    None
                } else {
                    self.fetch_file(session, key, &r.rel_path)?
                };
                self.core
                    .conflict_local_wins(folder.id, &folder.path, &r, bytes.as_deref())?;
            }
        }
        Ok(())
    }

    fn fetch_file(
        &self,
        session: &mut Session,
        key: &str,
        rel: &str,
    ) -> AppResult<Option<Vec<u8>>> {
        send_msg(
            session,
            &Msg::GetFile {
                key: key.to_string(),
                rel: rel.to_string(),
            },
        )?;
        let (found, size) = match recv_msg(session)? {
            Msg::FileStart { found, size } => (found, size),
            _ => return Err(AppError::msg("expected FileStart")),
        };
        if !found {
            return Ok(None);
        }
        Ok(Some(recv_chunks(session, size)?))
    }

    fn push_file(
        &self,
        session: &mut Session,
        key: &str,
        entry: &ManifestEntry,
        bytes: &[u8],
    ) -> AppResult<()> {
        send_msg(
            session,
            &Msg::PutFile {
                key: key.to_string(),
                entry: entry.clone(),
            },
        )?;
        if !entry.is_tombstone {
            send_chunks(session, bytes)?;
        }
        match recv_msg(session)? {
            Msg::Ack => Ok(()),
            _ => Err(AppError::msg("expected Ack")),
        }
    }

    fn log_transfer(&self, message: &str, rel: &str) {
        let conn = self.db.conn.lock().unwrap();
        let _ = conn.execute(
            "INSERT INTO activity (kind, message, rel_path, ts)
             VALUES ('transfer', ?1, ?2, ?3)",
            rusqlite::params![message, rel, crate::util::now_ms()],
        );
    }

    // ----- responder -------------------------------------------------------

    pub fn serve(&self, session: &mut Session) {
        loop {
            let msg = match recv_msg(session) {
                Ok(m) => m,
                Err(_) => break,
            };
            if self.handle_request(session, msg).is_err() {
                break;
            }
        }
    }

    fn handle_request(&self, session: &mut Session, msg: Msg) -> AppResult<()> {
        let peer_id = session.peer_id.clone();
        match msg {
            Msg::GetFolders => {
                let keys = self.local_folders(&peer_id).keys().cloned().collect();
                send_msg(session, &Msg::Folders { keys })
            }
            Msg::GetManifest { key } => {
                let folders = self.local_folders(&peer_id);
                let entries = match folders.get(&key) {
                    Some(f) => self.core.manifest(f.id).unwrap_or_default(),
                    None => Vec::new(),
                };
                send_msg(session, &Msg::Manifest { key, entries })
            }
            Msg::GetFile { key, rel } => {
                let folders = self.local_folders(&peer_id);
                let bytes = folders
                    .get(&key)
                    .and_then(|f| self.core.read_local_file(&f.path, &rel).ok());
                match bytes {
                    Some(data) => {
                        send_msg(
                            session,
                            &Msg::FileStart {
                                found: true,
                                size: data.len() as i64,
                            },
                        )?;
                        send_chunks(session, &data)
                    }
                    None => send_msg(
                        session,
                        &Msg::FileStart {
                            found: false,
                            size: 0,
                        },
                    ),
                }
            }
            Msg::PutFile { key, entry } => {
                let folders = self.local_folders(&peer_id);
                if let Some(folder) = folders.get(&key) {
                    if entry.is_tombstone {
                        let _ = self.core.apply_delete(folder.id, &folder.path, &entry);
                        self.log_transfer("Applied remote deletion", &entry.rel_path);
                    } else {
                        let bytes = recv_chunks(session, entry.size)?;
                        let _ = self
                            .core
                            .write_synced(folder.id, &folder.path, &entry, &bytes);
                        self.log_transfer("Received file", &entry.rel_path);
                    }
                    (self.notify)();
                } else if !entry.is_tombstone {
                    // Drain the chunks we won't use to keep the stream aligned.
                    let _ = recv_chunks(session, entry.size)?;
                }
                send_msg(session, &Msg::Ack)
            }
            Msg::Done => Ok(()),
            _ => Ok(()),
        }
    }
}

// ----- framing helpers -----------------------------------------------------

fn send_msg(session: &mut Session, msg: &Msg) -> AppResult<()> {
    let bytes = serde_json::to_vec(msg)?;
    session.send_frame(&bytes)
}

fn recv_msg(session: &mut Session) -> AppResult<Msg> {
    let bytes = session.recv_frame()?;
    Ok(serde_json::from_slice(&bytes)?)
}

fn num_chunks(size: i64) -> usize {
    if size <= 0 {
        0
    } else {
        ((size as usize) + CHUNK - 1) / CHUNK
    }
}

fn send_chunks(session: &mut Session, bytes: &[u8]) -> AppResult<()> {
    for chunk in bytes.chunks(CHUNK) {
        session.send_frame(chunk)?;
    }
    Ok(())
}

fn recv_chunks(session: &mut Session, size: i64) -> AppResult<Vec<u8>> {
    let mut out = Vec::with_capacity(size.max(0) as usize);
    for _ in 0..num_chunks(size) {
        let chunk = session.recv_frame()?;
        out.extend_from_slice(&chunk);
    }
    Ok(out)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::crypto::Identity;
    use crate::network::session;
    use std::collections::HashSet;
    use std::net::{TcpListener, TcpStream};
    use std::path::PathBuf;
    use std::sync::atomic::{AtomicU64, Ordering};
    use std::sync::Mutex;

    struct Dev {
        db: Arc<Db>,
        root: PathBuf,
        root_id: i64,
        identity: Identity,
        id: String,
        runner: Arc<SyncRunner>,
    }

    fn make_dev(id: &str) -> Dev {
        static COUNTER: AtomicU64 = AtomicU64::new(0);
        let n = COUNTER.fetch_add(1, Ordering::Relaxed);
        let base = std::env::temp_dir().join(format!(
            "chronosity-run-{}-{}-{}",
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
        let identity = Identity::load_or_create(&base.join("identity")).unwrap();
        let runner = SyncRunner::new(db.clone(), id.to_string(), Arc::new(|| {}));
        Dev {
            db,
            root,
            root_id,
            identity,
            id: id.to_string(),
            runner,
        }
    }

    fn index_file(d: &Dev, rel: &str, content: &[u8], vv: &str, mtime_ns: i64) {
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
            rusqlite::params![d.root_id, rel, hash, content.len() as i64, mtime_ns, vv],
        )
        .unwrap();
    }

    /// Run exactly one initiator round against a responder over a real
    /// mutually-authenticated loopback TLS session.
    fn one_round(initiator: &Dev, responder: &Dev) {
        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let addr = listener.local_addr().unwrap();

        let resp_trusted: session::TrustedSet = Arc::new(Mutex::new(
            HashSet::from([initiator.identity.fingerprint.clone()]),
        ));
        let resp_identity = responder.identity.clone();
        let resp_id = responder.id.clone();
        let resp_runner = responder.runner.clone();
        let handle = std::thread::spawn(move || {
            let (tcp, _) = listener.accept().unwrap();
            let mut sess =
                session::accept(tcp, &resp_identity, resp_trusted, &resp_id, "Responder")
                    .unwrap();
            resp_runner.serve(&mut sess);
        });

        let tcp = TcpStream::connect(addr).unwrap();
        let mut sess = session::connect(
            tcp,
            &initiator.identity,
            &responder.identity.fingerprint,
            &initiator.id,
            "Initiator",
        )
        .unwrap();
        let peer_id = sess.peer_id.clone();
        initiator.runner.round(&mut sess, &peer_id).unwrap();
        drop(sess); // close the connection so the responder's serve loop ends
        let _ = handle.join();
    }

    fn read(d: &Dev, rel: &str) -> Option<Vec<u8>> {
        std::fs::read(d.root.join(rel)).ok()
    }

    #[test]
    fn push_and_pull_over_real_tls_session() {
        // Ensure A is the initiator (smaller id) and has a file to push;
        // B has a different file that A should pull.
        let a = make_dev("AAAA");
        let b = make_dev("BBBB");
        index_file(&a, "from_a.txt", b"payload-A", "{\"AAAA\":1}", 100);
        index_file(&b, "from_b.txt", b"payload-B", "{\"BBBB\":1}", 100);

        one_round(&a, &b);

        // Pushed A -> B and pulled B -> A, all over the encrypted channel.
        assert_eq!(read(&b, "from_a.txt").as_deref(), Some(&b"payload-A"[..]));
        assert_eq!(read(&a, "from_b.txt").as_deref(), Some(&b"payload-B"[..]));
    }

    #[test]
    fn large_file_transfers_in_chunks_over_tls() {
        let a = make_dev("AAAA");
        let b = make_dev("BBBB");
        // Larger than one 4 MiB chunk to exercise chunking.
        let big = vec![7u8; CHUNK + 12345];
        index_file(&a, "big.bin", &big, "{\"AAAA\":1}", 100);

        one_round(&a, &b);

        assert_eq!(read(&b, "big.bin"), Some(big));
    }

    #[test]
    fn share_set_excludes_non_member_peer() {
        let a = make_dev("AAAA");
        let b = make_dev("BBBB");
        index_file(&a, "from_a.txt", b"payload-A", "{\"AAAA\":1}", 100);
        // Restrict A's folder to a device that is NOT B, so nothing should sync.
        {
            let conn = a.db.conn.lock().unwrap();
            conn.execute(
                "INSERT INTO devices (id, name) VALUES ('CCCC', 'Other')",
                [],
            )
            .unwrap();
            conn.execute(
                "INSERT INTO folder_membership (sync_root_id, device_id)
                 VALUES (?1, 'CCCC')",
                [a.root_id],
            )
            .unwrap();
        }

        one_round(&a, &b);

        assert_eq!(read(&b, "from_a.txt"), None);
    }

    #[test]
    fn concurrent_conflict_over_tls_keeps_newest() {
        let a = make_dev("AAAA");
        let b = make_dev("BBBB");
        // Concurrent edits to the same path; B newer by mtime -> B wins.
        index_file(&a, "doc.txt", b"A-version", "{\"AAAA\":2}", 100);
        index_file(&b, "doc.txt", b"B-version", "{\"AAAA\":1,\"BBBB\":1}", 200);

        one_round(&a, &b);

        assert_eq!(read(&a, "doc.txt").as_deref(), Some(&b"B-version"[..]));
        assert_eq!(read(&a, "doc.txt.conflict").as_deref(), Some(&b"A-version"[..]));
    }
}
