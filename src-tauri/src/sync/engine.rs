use std::collections::{HashMap, HashSet};
use std::path::{Path, PathBuf};
use std::sync::mpsc;
use std::sync::{Arc, Mutex};
use std::time::Duration;

use notify::{RecommendedWatcher, RecursiveMode, Watcher};
use serde_json::json;
use tauri::{AppHandle, Emitter};

use crate::db::Db;
use crate::sync::indexer::Indexer;

/// Quiet period before a burst of filesystem events is processed.
const DEBOUNCE: Duration = Duration::from_millis(1200);

pub const EVENT_CHANGED: &str = "chronosity://changed";

/// Orchestrates filesystem watching for every sync root and forwards
/// debounced change batches to the [`Indexer`], emitting UI events.
pub struct Engine {
    indexer: Arc<Indexer>,
    app: AppHandle,
    watchers: Mutex<HashMap<i64, RecommendedWatcher>>,
}

impl Engine {
    pub fn new(db: Arc<Db>, device_id: String, app: AppHandle) -> Arc<Self> {
        Arc::new(Engine {
            indexer: Arc::new(Indexer::new(db, device_id)),
            app,
            watchers: Mutex::new(HashMap::new()),
        })
    }

    /// Begin watching and indexing every enabled sync root.
    pub fn start_all(self: &Arc<Self>) {
        let me = self.clone();
        std::thread::spawn(move || {
            let roots = {
                let conn = me.indexer.db.conn.lock().unwrap();
                let mut stmt = match conn
                    .prepare("SELECT id, path FROM sync_roots WHERE enabled = 1")
                {
                    Ok(s) => s,
                    Err(_) => return,
                };
                stmt.query_map([], |r| {
                    Ok((r.get::<_, i64>(0)?, r.get::<_, String>(1)?))
                })
                .and_then(|m| m.collect::<Result<Vec<_>, _>>())
                .unwrap_or_default()
            };
            for (id, path) in roots {
                me.add_root(id, path);
            }
        });
    }

    /// Start watching a root and run an initial baseline scan.
    pub fn add_root(self: &Arc<Self>, id: i64, path: String) {
        self.start_watcher(id, path.clone());
        let me = self.clone();
        std::thread::spawn(move || {
            if me.indexer.scan_root(id, &path, true) {
                me.emit_changed(id);
            }
            // Always emit once so the UI reflects the freshly indexed folder.
            me.emit_changed(id);
        });
    }

    pub fn remove_root(&self, id: i64) {
        // Dropping the watcher stops its thread and closes the channel,
        // which terminates the associated debounce loop.
        self.watchers.lock().unwrap().remove(&id);
    }

    pub fn rescan(self: &Arc<Self>, id: i64, path: String) {
        let me = self.clone();
        std::thread::spawn(move || {
            me.indexer.scan_root(id, &path, true);
            me.emit_changed(id);
        });
    }

    fn start_watcher(self: &Arc<Self>, id: i64, root_path: String) {
        let (tx, rx) = mpsc::channel::<notify::Event>();
        let watcher =
            notify::recommended_watcher(move |res: notify::Result<notify::Event>| {
                if let Ok(event) = res {
                    let _ = tx.send(event);
                }
            });
        let mut watcher = match watcher {
            Ok(w) => w,
            Err(_) => return,
        };
        if watcher
            .watch(Path::new(&root_path), RecursiveMode::Recursive)
            .is_err()
        {
            return;
        }
        self.watchers.lock().unwrap().insert(id, watcher);

        // Debounce loop: gather a burst of events, then process once.
        let me = self.clone();
        std::thread::spawn(move || loop {
            let first = match rx.recv() {
                Ok(ev) => ev,
                Err(_) => break, // watcher dropped
            };
            let mut paths: HashSet<PathBuf> = first.paths.into_iter().collect();
            loop {
                match rx.recv_timeout(DEBOUNCE) {
                    Ok(ev) => paths.extend(ev.paths),
                    Err(mpsc::RecvTimeoutError::Timeout) => break,
                    Err(mpsc::RecvTimeoutError::Disconnected) => return,
                }
            }
            if me.indexer.handle_paths(id, &root_path, paths) {
                me.emit_changed(id);
            }
        });
    }

    fn emit_changed(&self, id: i64) {
        let _ = self.app.emit(EVENT_CHANGED, json!({ "syncRootId": id }));
    }
}
