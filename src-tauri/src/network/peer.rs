use std::collections::HashMap;
use std::net::IpAddr;
use std::sync::Mutex;

/// Runtime (non-persistent) knowledge about a peer learned from mDNS and
/// active sessions. Trust/pairing lives in the database; this tracks live
/// reachability and connection state.
#[derive(Debug, Clone)]
pub struct PeerInfo {
    pub device_id: String,
    pub name: String,
    pub fingerprint: String,
    pub addrs: Vec<IpAddr>,
    pub port: u16,
    pub last_seen_ms: i64,
    pub discovered: bool,
    pub connected: bool,
}

impl PeerInfo {
    pub fn primary_addr(&self) -> Option<IpAddr> {
        // Prefer IPv4 for broad LAN compatibility.
        self.addrs
            .iter()
            .find(|a| a.is_ipv4())
            .or_else(|| self.addrs.first())
            .copied()
    }
}

#[derive(Default)]
pub struct PeerRegistry {
    peers: Mutex<HashMap<String, PeerInfo>>,
}

impl PeerRegistry {
    pub fn new() -> Self {
        Self::default()
    }

    pub fn upsert_discovered(
        &self,
        device_id: &str,
        name: &str,
        fingerprint: &str,
        addrs: Vec<IpAddr>,
        port: u16,
        now_ms: i64,
    ) {
        let mut map = self.peers.lock().unwrap();
        let entry = map.entry(device_id.to_string()).or_insert_with(|| PeerInfo {
            device_id: device_id.to_string(),
            name: name.to_string(),
            fingerprint: fingerprint.to_string(),
            addrs: Vec::new(),
            port,
            last_seen_ms: now_ms,
            discovered: true,
            connected: false,
        });
        entry.name = name.to_string();
        if !fingerprint.is_empty() {
            entry.fingerprint = fingerprint.to_string();
        }
        entry.addrs = addrs;
        entry.port = port;
        entry.last_seen_ms = now_ms;
        entry.discovered = true;
    }

    pub fn mark_removed(&self, device_id: &str) {
        if let Some(p) = self.peers.lock().unwrap().get_mut(device_id) {
            p.discovered = false;
            p.connected = false;
        }
    }

    pub fn set_connected(&self, device_id: &str, connected: bool) {
        if let Some(p) = self.peers.lock().unwrap().get_mut(device_id) {
            p.connected = connected;
        }
    }

    #[allow(dead_code)] // used by diagnostics and future direct-connect flows
    pub fn get(&self, device_id: &str) -> Option<PeerInfo> {
        self.peers.lock().unwrap().get(device_id).cloned()
    }

    pub fn snapshot(&self) -> Vec<PeerInfo> {
        self.peers.lock().unwrap().values().cloned().collect()
    }

    /// Peers that are discovered on the network but not currently connected.
    pub fn connectable(&self) -> Vec<PeerInfo> {
        self.peers
            .lock()
            .unwrap()
            .values()
            .filter(|p| p.discovered && !p.connected && p.primary_addr().is_some())
            .cloned()
            .collect()
    }
}
