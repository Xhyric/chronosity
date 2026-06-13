use std::collections::BTreeMap;

/// A version vector maps a device id to a monotonically increasing counter.
/// It is stored in SQLite as a JSON object string.
pub type VersionVector = BTreeMap<String, u64>;

pub fn parse(s: &str) -> VersionVector {
    serde_json::from_str(s).unwrap_or_default()
}

pub fn to_json(vv: &VersionVector) -> String {
    serde_json::to_string(vv).unwrap_or_else(|_| "{}".to_string())
}

/// Increment this device's counter, returning the serialized vector.
pub fn bump_json(existing: &str, device_id: &str) -> String {
    let mut vv = parse(existing);
    let entry = vv.entry(device_id.to_string()).or_insert(0);
    *entry += 1;
    to_json(&vv)
}

/// Element-wise maximum of two vectors (used when merging remote state).
#[allow(dead_code)]
pub fn merge(a: &VersionVector, b: &VersionVector) -> VersionVector {
    let mut out = a.clone();
    for (k, v) in b {
        let e = out.entry(k.clone()).or_insert(0);
        *e = (*e).max(*v);
    }
    out
}

/// Ordering between two version vectors for concurrency detection.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
#[allow(dead_code)]
pub enum Causality {
    Equal,
    Ancestor,   // a happened-before b
    Descendant, // b happened-before a
    Concurrent, // neither dominates: a true conflict
}

#[allow(dead_code)]
pub fn compare(a: &VersionVector, b: &VersionVector) -> Causality {
    let mut a_greater = false;
    let mut b_greater = false;
    let keys: std::collections::BTreeSet<&String> = a.keys().chain(b.keys()).collect();
    for k in keys {
        let av = a.get(k).copied().unwrap_or(0);
        let bv = b.get(k).copied().unwrap_or(0);
        if av > bv {
            a_greater = true;
        } else if bv > av {
            b_greater = true;
        }
    }
    match (a_greater, b_greater) {
        (false, false) => Causality::Equal,
        (true, false) => Causality::Descendant,
        (false, true) => Causality::Ancestor,
        (true, true) => Causality::Concurrent,
    }
}
