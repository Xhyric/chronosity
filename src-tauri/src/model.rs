use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SyncRoot {
    pub id: i64,
    pub path: String,
    pub label: String,
    pub enabled: bool,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DirEntry {
    pub name: String,
    pub rel_path: String,
    pub is_dir: bool,
    pub size: i64,
    pub modified_ms: Option<i64>,
    pub status: String,
    pub content_hash: Option<String>,
    pub child_count: Option<i64>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DirListing {
    pub sync_root_id: i64,
    pub rel_path: String,
    pub entries: Vec<DirEntry>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct FileMeta {
    pub name: String,
    pub rel_path: String,
    pub is_dir: bool,
    pub size: i64,
    pub modified_ms: Option<i64>,
    pub created_ms: Option<i64>,
    pub status: String,
    pub content_hash: Option<String>,
    pub version_vector: Option<serde_json::Value>,
    pub last_synced_ms: Option<i64>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DeviceInfo {
    pub id: String,
    pub name: String,
    pub online: bool,
    pub connected: bool,
    pub paired: bool,
    pub fingerprint: Option<String>,
    pub short_fingerprint: Option<String>,
    pub last_seen_ms: Option<i64>,
    pub paired_at_ms: Option<i64>,
    pub address: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct IdentityInfo {
    pub device_id: String,
    pub name: String,
    pub fingerprint: String,
    pub short_fingerprint: String,
    pub port: u16,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ActivityItem {
    pub id: i64,
    pub kind: String,
    pub message: String,
    pub rel_path: Option<String>,
    pub peer: Option<String>,
    pub timestamp_ms: i64,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SyncStats {
    pub synced: i64,
    pub pending: i64,
    pub conflicts: i64,
    pub transferring: i64,
}
