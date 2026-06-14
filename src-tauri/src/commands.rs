use std::fs;

use rusqlite::OptionalExtension;
use tauri::State;

use crate::error::{AppError, AppResult};
use crate::model::*;
use crate::state::AppState;
use crate::util::{join_rel, now_ms, resolve_within, system_time_to_ms};

fn get_root_path(state: &AppState, id: i64) -> AppResult<String> {
    let conn = state.db.conn.lock().unwrap();
    conn.query_row("SELECT path FROM sync_roots WHERE id = ?1", [id], |r| {
        r.get::<_, String>(0)
    })
    .optional()?
    .ok_or_else(|| AppError::msg("sync folder not found"))
}

#[tauri::command]
pub fn list_sync_roots(state: State<AppState>) -> AppResult<Vec<SyncRoot>> {
    let conn = state.db.conn.lock().unwrap();
    let mut stmt = conn.prepare(
        "SELECT id, path, label, enabled FROM sync_roots ORDER BY label COLLATE NOCASE",
    )?;
    let rows = stmt.query_map([], |r| {
        Ok(SyncRoot {
            id: r.get(0)?,
            path: r.get(1)?,
            label: r.get(2)?,
            enabled: r.get::<_, i64>(3)? != 0,
        })
    })?;
    Ok(rows.collect::<Result<_, _>>()?)
}

#[tauri::command]
pub fn add_sync_root(
    state: State<AppState>,
    path: String,
    label: Option<String>,
) -> AppResult<SyncRoot> {
    let p = std::path::Path::new(&path);
    if !p.is_dir() {
        return Err(AppError::msg("selected path is not a folder"));
    }
    let label = label.unwrap_or_else(|| {
        p.file_name()
            .map(|s| s.to_string_lossy().to_string())
            .unwrap_or_else(|| path.clone())
    });

    let conn = state.db.conn.lock().unwrap();
    conn.execute(
        "INSERT INTO sync_roots (path, label, folder_key) VALUES (?1, ?2, ?2)
         ON CONFLICT(path) DO UPDATE SET label = excluded.label",
        rusqlite::params![path, label],
    )?;
    let id: i64 = conn.query_row(
        "SELECT id FROM sync_roots WHERE path = ?1",
        [&path],
        |r| r.get(0),
    )?;
    // This device is always a member of folders it hosts.
    conn.execute(
        "INSERT OR IGNORE INTO folder_membership (sync_root_id, device_id)
         VALUES (?1, ?2)",
        rusqlite::params![id, state.device_id],
    )?;
    drop(conn);

    // Begin watching and indexing the new folder in the background.
    if let Some(engine) = state.engine() {
        engine.add_root(id, path.clone());
    }

    Ok(SyncRoot {
        id,
        path,
        label,
        enabled: true,
    })
}

#[tauri::command]
pub fn remove_sync_root(state: State<AppState>, id: i64) -> AppResult<()> {
    if let Some(engine) = state.engine() {
        engine.remove_root(id);
    }
    let conn = state.db.conn.lock().unwrap();
    conn.execute("DELETE FROM sync_roots WHERE id = ?1", [id])?;
    conn.execute("DELETE FROM file_entries WHERE sync_root_id = ?1", [id])?;
    Ok(())
}

#[tauri::command]
pub fn list_directory(
    state: State<AppState>,
    sync_root_id: i64,
    rel_path: String,
) -> AppResult<DirListing> {
    let root = get_root_path(&state, sync_root_id)?;
    let dir = resolve_within(std::path::Path::new(&root), &rel_path)?;

    let mut entries = Vec::new();
    let conn = state.db.conn.lock().unwrap();
    let mut status_stmt = conn.prepare(
        "SELECT status, content_hash FROM file_entries
         WHERE sync_root_id = ?1 AND rel_path = ?2 AND is_tombstone = 0",
    )?;

    for entry in fs::read_dir(&dir)? {
        let entry = entry?;
        let name = entry.file_name().to_string_lossy().to_string();
        // Hide Chronosity's own conflict bookkeeping noise and dotfiles-less.
        let meta = match entry.metadata() {
            Ok(m) => m,
            Err(_) => continue,
        };
        let is_dir = meta.is_dir();
        let child_rel = join_rel(&rel_path, &name);

        let (status, content_hash): (String, Option<String>) = status_stmt
            .query_row(
                rusqlite::params![sync_root_id, child_rel],
                |r| Ok((r.get::<_, String>(0)?, r.get::<_, Option<String>>(1)?)),
            )
            .optional()?
            .unwrap_or_else(|| ("local".to_string(), None));

        let child_count = if is_dir {
            fs::read_dir(entry.path())
                .map(|it| it.count() as i64)
                .ok()
        } else {
            None
        };

        entries.push(DirEntry {
            name,
            rel_path: child_rel,
            is_dir,
            size: if is_dir { 0 } else { meta.len() as i64 },
            modified_ms: meta.modified().ok().and_then(system_time_to_ms),
            status,
            content_hash,
            child_count,
        });
    }

    Ok(DirListing {
        sync_root_id,
        rel_path,
        entries,
    })
}

#[tauri::command]
pub fn get_file_metadata(
    state: State<AppState>,
    sync_root_id: i64,
    rel_path: String,
) -> AppResult<FileMeta> {
    let root = get_root_path(&state, sync_root_id)?;
    let abs = resolve_within(std::path::Path::new(&root), &rel_path)?;
    let meta = fs::metadata(&abs)?;

    let name = abs
        .file_name()
        .map(|s| s.to_string_lossy().to_string())
        .unwrap_or_default();

    let conn = state.db.conn.lock().unwrap();
    let indexed: Option<(String, Option<String>, String, Option<i64>)> = conn
        .query_row(
            "SELECT status, content_hash, version_vector, last_synced
             FROM file_entries WHERE sync_root_id = ?1 AND rel_path = ?2",
            rusqlite::params![sync_root_id, rel_path],
            |r| {
                Ok((
                    r.get::<_, String>(0)?,
                    r.get::<_, Option<String>>(1)?,
                    r.get::<_, String>(2)?,
                    r.get::<_, Option<i64>>(3)?,
                ))
            },
        )
        .optional()?;

    let (status, content_hash, version_vector, last_synced_ms) = match indexed {
        Some((s, h, vv, ls)) => {
            let parsed = serde_json::from_str::<serde_json::Value>(&vv).ok();
            let parsed = parsed.filter(|v| {
                v.as_object().map(|o| !o.is_empty()).unwrap_or(false)
            });
            (s, h, parsed, ls)
        }
        None => ("local".to_string(), None, None, None),
    };

    Ok(FileMeta {
        name,
        rel_path,
        is_dir: meta.is_dir(),
        size: if meta.is_dir() { 0 } else { meta.len() as i64 },
        modified_ms: meta.modified().ok().and_then(system_time_to_ms),
        created_ms: meta.created().ok().and_then(system_time_to_ms),
        status,
        content_hash,
        version_vector,
        last_synced_ms,
    })
}

#[tauri::command]
pub fn get_sync_stats(
    state: State<AppState>,
    sync_root_id: i64,
) -> AppResult<SyncStats> {
    let conn = state.db.conn.lock().unwrap();
    let count = |status: &str| -> AppResult<i64> {
        Ok(conn.query_row(
            "SELECT COUNT(*) FROM file_entries
             WHERE sync_root_id = ?1 AND is_dir = 0 AND is_tombstone = 0 AND status = ?2",
            rusqlite::params![sync_root_id, status],
            |r| r.get(0),
        )?)
    };
    let transferring: i64 = conn.query_row(
        "SELECT COUNT(*) FROM file_entries
         WHERE sync_root_id = ?1 AND is_dir = 0 AND status IN ('pushing','pulling')",
        [sync_root_id],
        |r| r.get(0),
    )?;
    Ok(SyncStats {
        synced: count("synced")?,
        pending: count("pending")?,
        conflicts: count("conflict")?,
        transferring,
    })
}

#[tauri::command]
pub fn list_devices(state: State<AppState>) -> AppResult<Vec<DeviceInfo>> {
    use crate::crypto::short_fp;
    use std::collections::HashMap;

    // Live runtime state from the mesh (discovery + active sessions).
    let mut live: HashMap<String, (bool, bool, Option<String>)> = HashMap::new();
    if let Some(mesh) = state.mesh() {
        for p in mesh.registry().snapshot() {
            let addr = p.primary_addr().map(|a| a.to_string());
            live.insert(p.device_id.clone(), (p.discovered, p.connected, addr));
        }
    }

    let conn = state.db.conn.lock().unwrap();
    let mut stmt = conn.prepare(
        "SELECT id, name, address, last_seen, paired_at, trusted, fingerprint
         FROM devices WHERE id != ?1 ORDER BY name COLLATE NOCASE",
    )?;
    let rows = stmt.query_map([&state.device_id], |r| {
        let id: String = r.get(0)?;
        let stored_addr: Option<String> = r.get(2)?;
        let trusted: i64 = r.get(5)?;
        let fingerprint: Option<String> = r.get(6)?;
        let (discovered, connected, live_addr) = live
            .get(&id)
            .cloned()
            .unwrap_or((false, false, None));
        Ok(DeviceInfo {
            id,
            name: r.get(1)?,
            online: discovered || connected,
            connected,
            paired: trusted != 0,
            short_fingerprint: fingerprint.as_deref().map(short_fp),
            fingerprint,
            last_seen_ms: r.get(3)?,
            paired_at_ms: r.get(4)?,
            address: live_addr.or(stored_addr),
        })
    })?;
    Ok(rows.collect::<Result<_, _>>()?)
}

#[tauri::command]
pub fn get_identity(state: State<AppState>) -> AppResult<crate::model::IdentityInfo> {
    let port = state.mesh().map(|m| m.port()).unwrap_or(0);
    Ok(crate::model::IdentityInfo {
        device_id: state.device_id.clone(),
        name: state.device_name.clone(),
        fingerprint: state.identity.fingerprint.clone(),
        short_fingerprint: state.identity.short_fingerprint(),
        port,
    })
}

#[tauri::command]
pub fn pair_device(state: State<AppState>, device_id: String) -> AppResult<()> {
    let conn = state.db.conn.lock().unwrap();
    let fingerprint: Option<String> = conn
        .query_row(
            "SELECT fingerprint FROM devices WHERE id = ?1",
            [&device_id],
            |r| r.get(0),
        )
        .optional()?;
    let fingerprint = fingerprint
        .filter(|f| !f.is_empty())
        .ok_or_else(|| AppError::msg("device has no known fingerprint yet"))?;

    conn.execute(
        "UPDATE devices SET trusted = 1, paired_at = ?2 WHERE id = ?1",
        rusqlite::params![device_id, now_ms()],
    )?;
    conn.execute(
        "INSERT INTO activity (kind, message, peer, ts) VALUES ('connection', 'Paired device', ?1, ?2)",
        rusqlite::params![device_id, now_ms()],
    )?;
    drop(conn);

    if let Some(mesh) = state.mesh() {
        mesh.set_trusted(&fingerprint, true);
    }
    Ok(())
}

#[tauri::command]
pub fn unpair_device(state: State<AppState>, device_id: String) -> AppResult<()> {
    let conn = state.db.conn.lock().unwrap();
    let fingerprint: Option<String> = conn
        .query_row(
            "SELECT fingerprint FROM devices WHERE id = ?1",
            [&device_id],
            |r| r.get(0),
        )
        .optional()?;
    conn.execute(
        "UPDATE devices SET trusted = 0, paired_at = NULL WHERE id = ?1",
        [&device_id],
    )?;
    drop(conn);

    if let Some(mesh) = state.mesh() {
        if let Some(fp) = fingerprint {
            mesh.set_trusted(&fp, false);
        }
    }
    Ok(())
}

#[tauri::command]
pub fn list_activity(
    state: State<AppState>,
    limit: Option<i64>,
) -> AppResult<Vec<ActivityItem>> {
    let limit = limit.unwrap_or(100).clamp(1, 1000);
    let conn = state.db.conn.lock().unwrap();
    let mut stmt = conn.prepare(
        "SELECT id, kind, message, rel_path, peer, ts
         FROM activity ORDER BY ts DESC, id DESC LIMIT ?1",
    )?;
    let rows = stmt.query_map([limit], |r| {
        Ok(ActivityItem {
            id: r.get(0)?,
            kind: r.get(1)?,
            message: r.get(2)?,
            rel_path: r.get(3)?,
            peer: r.get(4)?,
            timestamp_ms: r.get(5)?,
        })
    })?;
    Ok(rows.collect::<Result<_, _>>()?)
}

#[tauri::command]
pub fn rescan_sync_root(
    state: State<AppState>,
    sync_root_id: i64,
) -> AppResult<()> {
    let path = get_root_path(&state, sync_root_id)?;
    if let Some(engine) = state.engine() {
        engine.rescan(sync_root_id, path);
    }
    Ok(())
}

#[tauri::command]
pub fn get_settings(state: State<AppState>) -> AppResult<crate::settings::Settings> {
    Ok(crate::settings::load(&state.db))
}

#[tauri::command]
pub fn save_settings(
    state: State<AppState>,
    settings: crate::settings::Settings,
) -> AppResult<()> {
    crate::settings::save(&state.db, &settings)?;
    // Re-scan so newly excluded files are dropped and newly included indexed.
    if let Some(engine) = state.engine() {
        let conn = state.db.conn.lock().unwrap();
        let mut stmt =
            conn.prepare("SELECT id, path FROM sync_roots WHERE enabled = 1")?;
        let roots: Vec<(i64, String)> = stmt
            .query_map([], |r| Ok((r.get(0)?, r.get(1)?)))?
            .collect::<Result<_, _>>()?;
        drop(stmt);
        drop(conn);
        for (id, path) in roots {
            engine.rescan(id, path);
        }
    }
    Ok(())
}

// ─── License activation (Phase 6) ─────────────────────────────────────────

#[tauri::command]
pub async fn activate_license(
    state: State<'_, AppState>,
    license_key: String,
) -> AppResult<()> {
    let api_url = std::env::var("CHRONOSITY_API_URL")
        .unwrap_or_else(|_| "https://chronosity.com".to_string());

    let device_id = state.device_id.clone();
    let client = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(10))
        .build()
        .map_err(|e| AppError::msg(&e.to_string()))?;

    let resp = client
        .post(format!("{api_url}/api/license/activate"))
        .json(&serde_json::json!({
            "key": license_key.trim().to_uppercase(),
            "deviceFingerprint": device_id,
        }))
        .send()
        .await
        .map_err(|e| AppError::msg(&format!("Network error: {}", e)))?;

    if !resp.status().is_success() {
        let msg = resp.text().await.unwrap_or_default();
        return Err(AppError::msg(&format!("Invalid license key: {}", msg)));
    }

    let key = license_key.trim().to_uppercase();
    let conn = state.db.conn.lock().unwrap();
    conn.execute(
        "INSERT OR REPLACE INTO meta (key, value) VALUES ('license_key', ?1)",
        [&key],
    )?;
    conn.execute(
        "INSERT OR REPLACE INTO meta (key, value) VALUES ('license_activated_at', ?1)",
        [&crate::util::now_ms().to_string()],
    )?;
    Ok(())
}

#[derive(serde::Serialize)]
pub struct LicenseStatus {
    pub activated: bool,
    pub key: Option<String>,
    pub activated_at_ms: Option<i64>,
}

#[tauri::command]
pub fn get_license_status(state: State<AppState>) -> AppResult<LicenseStatus> {
    let conn = state.db.conn.lock().unwrap();
    let key: Option<String> = conn
        .query_row("SELECT value FROM meta WHERE key = 'license_key'", [], |r| {
            r.get(0)
        })
        .optional()?;
    let at: Option<String> = conn
        .query_row(
            "SELECT value FROM meta WHERE key = 'license_activated_at'",
            [],
            |r| r.get(0),
        )
        .optional()?;
    Ok(LicenseStatus {
        activated: key.is_some(),
        activated_at_ms: at.as_deref().and_then(|s| s.parse().ok()),
        key,
    })
}

#[tauri::command]
pub fn list_folder_members(
    state: State<AppState>,
    sync_root_id: i64,
) -> AppResult<Vec<String>> {
    let conn = state.db.conn.lock().unwrap();
    let mut stmt = conn.prepare(
        "SELECT device_id FROM folder_membership WHERE sync_root_id = ?1",
    )?;
    let rows = stmt.query_map([sync_root_id], |r| r.get::<_, String>(0))?;
    Ok(rows.collect::<Result<_, _>>()?)
}

#[tauri::command]
pub fn set_folder_member(
    state: State<AppState>,
    sync_root_id: i64,
    device_id: String,
    member: bool,
) -> AppResult<()> {
    let conn = state.db.conn.lock().unwrap();
    if member {
        conn.execute(
            "INSERT OR IGNORE INTO folder_membership (sync_root_id, device_id)
             VALUES (?1, ?2)",
            rusqlite::params![sync_root_id, device_id],
        )?;
    } else {
        conn.execute(
            "DELETE FROM folder_membership WHERE sync_root_id = ?1 AND device_id = ?2",
            rusqlite::params![sync_root_id, device_id],
        )?;
    }
    Ok(())
}
