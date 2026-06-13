use serde::{Deserialize, Serialize};

/// File transfer chunk size (4 MiB).
pub const CHUNK: usize = 4 * 1024 * 1024;

/// One entry in a folder manifest. Field names are shared verbatim between
/// peers (Rust <-> Rust), so the default serde naming is fine.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct ManifestEntry {
    pub rel_path: String,
    pub hash: Option<String>,
    pub size: i64,
    pub mtime_ns: i64,
    pub version_vector: String,
    pub is_tombstone: bool,
}

/// Control messages exchanged over the secure session. Bulk file bytes follow
/// the relevant message as separate raw frames.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "t")]
pub enum Msg {
    /// Initiator -> responder: list the responder's folder keys.
    GetFolders,
    Folders {
        keys: Vec<String>,
    },
    /// Request the responder's manifest for a folder.
    GetManifest {
        key: String,
    },
    Manifest {
        key: String,
        entries: Vec<ManifestEntry>,
    },
    /// Request a file's bytes. Answered by `FileStart` + raw chunk frames.
    GetFile {
        key: String,
        rel: String,
    },
    FileStart {
        found: bool,
        size: i64,
    },
    /// Push a file to the responder. If `is_tombstone`, no chunks follow;
    /// otherwise `FileStart`-style raw chunk frames follow this message.
    PutFile {
        key: String,
        entry: ManifestEntry,
    },
    /// Acknowledge an applied push.
    Ack,
    /// Graceful end of a sync round.
    Done,
}
