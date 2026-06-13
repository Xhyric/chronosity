// Networking layer: discovery (mDNS), peer registry, pinned-TLS sessions,
// and the full-mesh connection manager.

pub mod discovery;
pub mod mesh;
pub mod peer;
pub mod session;
pub mod sync_runner;

pub use mesh::Mesh;
