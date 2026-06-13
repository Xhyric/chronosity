use std::collections::HashSet;
use std::net::{TcpListener, TcpStream};
use std::sync::{Arc, Mutex};
use std::time::Duration;

use mdns_sd::{ServiceDaemon, ServiceEvent};
use serde_json::json;
use tauri::{AppHandle, Emitter};

use crate::crypto::Identity;
use crate::db::Db;
use crate::network::discovery::{self, SERVICE_TYPE};
use crate::network::peer::PeerRegistry;
use crate::network::session::{self, Session, TrustedSet};
use crate::network::sync_runner::SyncRunner;
use crate::util::now_ms;

pub const EVENT_DEVICES: &str = "chronosity://devices";

const CONNECT_TICK: Duration = Duration::from_secs(5);

/// Full-mesh connection manager: advertises and discovers peers over mDNS,
/// accepts and dials pinned-TLS sessions to trusted peers, and tracks
/// live connection state.
pub struct Mesh {
    db: Arc<Db>,
    identity: Arc<Identity>,
    device_id: String,
    device_name: String,
    app: AppHandle,
    registry: Arc<PeerRegistry>,
    trusted: TrustedSet,
    connecting: Mutex<HashSet<String>>,
    port: Mutex<u16>,
    daemon: Mutex<Option<ServiceDaemon>>,
    runner: Arc<SyncRunner>,
}

impl Mesh {
    pub fn new(
        db: Arc<Db>,
        identity: Arc<Identity>,
        device_id: String,
        device_name: String,
        app: AppHandle,
    ) -> Arc<Self> {
        let notify_app = app.clone();
        let runner = SyncRunner::new(
            Arc::clone(&db),
            device_id.clone(),
            Arc::new(move || {
                let _ = notify_app.emit("chronosity://changed", json!({}));
            }),
        );
        Arc::new(Mesh {
            db,
            identity,
            device_id,
            device_name,
            app,
            registry: Arc::new(PeerRegistry::new()),
            trusted: Arc::new(Mutex::new(HashSet::new())),
            connecting: Mutex::new(HashSet::new()),
            port: Mutex::new(0),
            daemon: Mutex::new(None),
            runner,
        })
    }

    pub fn registry(&self) -> &Arc<PeerRegistry> {
        &self.registry
    }

    pub fn port(&self) -> u16 {
        *self.port.lock().unwrap()
    }

    /// Update the in-memory trusted set when a device is paired/unpaired.
    pub fn set_trusted(&self, fingerprint: &str, trusted: bool) {
        if fingerprint.is_empty() {
            return;
        }
        let mut set = self.trusted.lock().unwrap();
        if trusted {
            set.insert(fingerprint.to_string());
        } else {
            set.remove(fingerprint);
        }
    }

    pub fn start(self: &Arc<Self>) {
        // Persist our own fingerprint and load trusted peers.
        let trusted_fps: Vec<String> = {
            let conn = self.db.conn.lock().unwrap();
            let _ = conn.execute(
                "UPDATE devices SET fingerprint = ?2 WHERE id = ?1",
                rusqlite::params![self.device_id, self.identity.fingerprint],
            );
            let mut fps = Vec::new();
            if let Ok(mut stmt) = conn.prepare(
                "SELECT fingerprint FROM devices WHERE trusted = 1 AND fingerprint IS NOT NULL",
            ) {
                if let Ok(rows) = stmt.query_map([], |r| r.get::<_, String>(0)) {
                    fps = rows.flatten().collect();
                }
            }
            fps
        };
        {
            let mut set = self.trusted.lock().unwrap();
            for fp in trusted_fps {
                set.insert(fp);
            }
        }

        // Bind the session listener first so we can advertise the real port.
        let listener = match TcpListener::bind("0.0.0.0:0") {
            Ok(l) => l,
            Err(_) => return,
        };
        let port = listener.local_addr().map(|a| a.port()).unwrap_or(0);
        *self.port.lock().unwrap() = port;

        self.start_listener(listener);
        self.start_discovery(port);
        self.start_connector();
    }

    fn start_listener(self: &Arc<Self>, listener: TcpListener) {
        let me = self.clone();
        std::thread::spawn(move || {
            for incoming in listener.incoming() {
                let Ok(tcp) = incoming else { continue };
                let me2 = me.clone();
                std::thread::spawn(move || {
                    let trusted = me2.trusted.clone();
                    match session::accept(
                        tcp,
                        &me2.identity,
                        trusted,
                        &me2.device_id,
                        &me2.device_name,
                    ) {
                        Ok(sess) => me2.run_accepted(sess),
                        Err(_) => {}
                    }
                });
            }
        });
    }

    fn start_discovery(self: &Arc<Self>, port: u16) {
        let daemon = match ServiceDaemon::new() {
            Ok(d) => d,
            Err(_) => return, // run without mDNS (direct connections still work)
        };
        let _ = discovery::advertise(
            &daemon,
            &self.device_id,
            &self.device_name,
            &self.identity.fingerprint,
            port,
        );

        let receiver = match daemon.browse(SERVICE_TYPE) {
            Ok(r) => r,
            Err(_) => return,
        };
        *self.daemon.lock().unwrap() = Some(daemon);

        let me = self.clone();
        std::thread::spawn(move || {
            while let Ok(event) = receiver.recv() {
                match event {
                    ServiceEvent::ServiceResolved(info) => {
                        if let Some(p) = discovery::parse_resolved(&info) {
                            if p.device_id == me.device_id {
                                continue; // ignore ourselves
                            }
                            me.registry.upsert_discovered(
                                &p.device_id,
                                &p.name,
                                &p.fingerprint,
                                p.addrs,
                                p.port,
                                now_ms(),
                            );
                            me.persist_discovered(&p.device_id, &p.name, &p.fingerprint);
                            me.emit_devices();
                        }
                    }
                    ServiceEvent::ServiceRemoved(_ty, fullname) => {
                        if let Some(id) = discovery::instance_from_fullname(&fullname) {
                            me.registry.mark_removed(&id);
                            me.emit_devices();
                        }
                    }
                    _ => {}
                }
            }
        });
    }

    fn start_connector(self: &Arc<Self>) {
        let me = self.clone();
        std::thread::spawn(move || loop {
            std::thread::sleep(CONNECT_TICK);
            let trusted = me.trusted.lock().unwrap().clone();
            for peer in me.registry.connectable() {
                if peer.fingerprint.is_empty() || !trusted.contains(&peer.fingerprint) {
                    continue;
                }
                // Single initiator per pair: only the smaller device id dials;
                // the other side accepts and serves.
                if me.device_id >= peer.device_id {
                    continue;
                }
                {
                    let mut connecting = me.connecting.lock().unwrap();
                    if !connecting.insert(peer.device_id.clone()) {
                        continue; // a dial is already in flight
                    }
                }
                let me2 = me.clone();
                std::thread::spawn(move || {
                    me2.dial(peer);
                });
            }
        });
    }

    fn dial(self: &Arc<Self>, peer: crate::network::peer::PeerInfo) {
        let result = (|| {
            let addr = peer.primary_addr()?;
            let tcp =
                TcpStream::connect((addr, peer.port)).ok()?;
            session::connect(
                tcp,
                &self.identity,
                &peer.fingerprint,
                &self.device_id,
                &self.device_name,
            )
            .ok()
        })();

        self.connecting.lock().unwrap().remove(&peer.device_id);

        if let Some(mut sess) = result {
            let peer_id = sess.peer_id.clone();
            self.registry.set_connected(&peer_id, true);
            self.log_activity("connection", "Connected to peer", &sess.peer_name);
            self.emit_devices();

            // Drive reconciliation rounds until the connection drops.
            self.runner.run_initiator(&mut sess);

            self.registry.set_connected(&peer_id, false);
            self.log_activity("connection", "Disconnected from peer", &sess.peer_name);
            self.emit_devices();
        }
    }

    fn run_accepted(self: &Arc<Self>, mut sess: Session) {
        let peer_id = sess.peer_id.clone();
        self.registry.set_connected(&peer_id, true);
        self.emit_devices();

        // Serve the initiator's sync requests until the channel closes.
        self.runner.serve(&mut sess);

        self.registry.set_connected(&peer_id, false);
        self.emit_devices();
    }

    fn persist_discovered(&self, device_id: &str, name: &str, fingerprint: &str) {
        let conn = self.db.conn.lock().unwrap();
        let _ = conn.execute(
            "INSERT INTO devices (id, name, fingerprint, last_seen)
             VALUES (?1, ?2, ?3, ?4)
             ON CONFLICT(id) DO UPDATE SET
                name = excluded.name,
                fingerprint = COALESCE(NULLIF(excluded.fingerprint, ''), devices.fingerprint),
                last_seen = excluded.last_seen",
            rusqlite::params![device_id, name, fingerprint, now_ms()],
        );
    }

    fn log_activity(&self, kind: &str, message: &str, peer: &str) {
        let conn = self.db.conn.lock().unwrap();
        let _ = conn.execute(
            "INSERT INTO activity (kind, message, peer, ts) VALUES (?1, ?2, ?3, ?4)",
            rusqlite::params![kind, message, peer, now_ms()],
        );
    }

    fn emit_devices(&self) {
        let _ = self.app.emit(EVENT_DEVICES, json!({}));
    }
}
