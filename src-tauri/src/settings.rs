use serde::{Deserialize, Serialize};

use crate::db::Db;
use crate::error::AppResult;

const SETTINGS_KEY: &str = "settings";

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Settings {
    /// Glob-ish patterns whose matching files are never indexed or synced.
    pub excluded_globs: Vec<String>,
    /// Upload throttle in kilobytes/second. 0 means unlimited (advisory in v1).
    pub bandwidth_limit_kbps: u64,
}

impl Default for Settings {
    fn default() -> Self {
        Settings {
            excluded_globs: vec![
                ".DS_Store".into(),
                "Thumbs.db".into(),
                "desktop.ini".into(),
                "~$*".into(),
                "*.tmp".into(),
                "*.crdownload".into(),
                ".git".into(),
                "node_modules".into(),
            ],
            bandwidth_limit_kbps: 0,
        }
    }
}

pub fn load(db: &Db) -> Settings {
    let conn = db.conn.lock().unwrap();
    let raw: Option<String> = conn
        .query_row(
            "SELECT value FROM meta WHERE key = ?1",
            [SETTINGS_KEY],
            |r| r.get(0),
        )
        .ok();
    raw.and_then(|s| serde_json::from_str(&s).ok())
        .unwrap_or_default()
}

pub fn save(db: &Db, settings: &Settings) -> AppResult<()> {
    let json = serde_json::to_string(settings)?;
    let conn = db.conn.lock().unwrap();
    conn.execute(
        "INSERT INTO meta (key, value) VALUES (?1, ?2)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value",
        rusqlite::params![SETTINGS_KEY, json],
    )?;
    Ok(())
}

/// Returns true if a relative path should be skipped from indexing/sync.
pub fn is_excluded(rel: &str, patterns: &[String]) -> bool {
    let base = rel.rsplit('/').next().unwrap_or(rel);
    // Also test each path segment so a directory pattern like "node_modules"
    // excludes everything beneath it.
    patterns.iter().any(|p| {
        wildcard_match(p, rel)
            || wildcard_match(p, base)
            || rel.split('/').any(|seg| wildcard_match(p, seg))
    })
}

/// Minimal glob matcher supporting `*` as a multi-character wildcard.
fn wildcard_match(pattern: &str, text: &str) -> bool {
    if !pattern.contains('*') {
        return pattern == text;
    }
    let parts: Vec<&str> = pattern.split('*').collect();
    let mut pos = 0usize;
    for (i, part) in parts.iter().enumerate() {
        if part.is_empty() {
            continue;
        }
        if i == 0 {
            // Must match at the very start.
            if !text[pos..].starts_with(part) {
                return false;
            }
            pos += part.len();
        } else if i == parts.len() - 1 {
            // Must match at the very end.
            return text[pos..].ends_with(part);
        } else {
            match text[pos..].find(part) {
                Some(idx) => pos += idx + part.len(),
                None => return false,
            }
        }
    }
    true
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn matches_extensions_and_names() {
        let pats = vec![
            "*.tmp".to_string(),
            "node_modules".to_string(),
            "~$*".to_string(),
        ];
        assert!(is_excluded("a/b/file.tmp", &pats));
        assert!(is_excluded("node_modules/pkg/index.js", &pats));
        assert!(is_excluded("~$report.docx", &pats));
        assert!(!is_excluded("docs/report.docx", &pats));
        assert!(!is_excluded("notes.txt", &pats));
    }

    #[test]
    fn wildcard_middle_and_exact() {
        assert!(wildcard_match("a*c", "abc"));
        assert!(wildcard_match("a*c", "ac"));
        assert!(wildcard_match("*cache*", "my-cache-dir"));
        assert!(!wildcard_match("a*c", "abd"));
        assert!(wildcard_match("exact", "exact"));
        assert!(!wildcard_match("exact", "exactly"));
    }
}
