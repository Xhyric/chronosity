use std::collections::HashSet;
use std::io::{Read, Write};
use std::net::TcpStream;
use std::sync::{Arc, Mutex};

use rustls::client::danger::{HandshakeSignatureValid, ServerCertVerified, ServerCertVerifier};
use rustls::crypto::{verify_tls12_signature, verify_tls13_signature, WebPkiSupportedAlgorithms};
use rustls::pki_types::{
    CertificateDer, PrivateKeyDer, PrivatePkcs8KeyDer, ServerName, UnixTime,
};
use rustls::server::danger::{ClientCertVerified, ClientCertVerifier};
use rustls::{
    ClientConfig, ClientConnection, DigitallySignedStruct, DistinguishedName, ServerConfig,
    ServerConnection, SignatureScheme, StreamOwned,
};
use serde::{Deserialize, Serialize};

use crate::crypto::{fingerprint, Identity};
use crate::error::{AppError, AppResult};

pub const PROTO_VERSION: u32 = 1;
const MAX_FRAME: u32 = 64 * 1024 * 1024;

/// Shared, mutable set of trusted peer certificate fingerprints.
pub type TrustedSet = Arc<Mutex<HashSet<String>>>;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Hello {
    pub device_id: String,
    pub name: String,
    pub fingerprint: String,
    pub proto: u32,
}

/// An established, mutually-authenticated session with a peer. The stream is
/// reusable by higher layers (the sync protocol) via length-prefixed frames.
pub struct Session {
    pub peer_id: String,
    pub peer_name: String,
    #[allow(dead_code)] // retained for diagnostics / future re-pinning checks
    pub peer_fingerprint: String,
    stream: Box<dyn ReadWrite + Send>,
}

impl Session {
    pub fn send_frame(&mut self, bytes: &[u8]) -> AppResult<()> {
        write_frame(&mut self.stream, bytes)
    }

    pub fn recv_frame(&mut self) -> AppResult<Vec<u8>> {
        read_frame(&mut self.stream)
    }
}

pub trait ReadWrite: Read + Write {}
impl<T: Read + Write> ReadWrite for T {}

fn ring_algs() -> WebPkiSupportedAlgorithms {
    rustls::crypto::ring::default_provider().signature_verification_algorithms
}

// ----- pinned certificate verifiers -------------------------------------

struct PinnedServerVerifier {
    expected_fp: String,
    algs: WebPkiSupportedAlgorithms,
}

impl std::fmt::Debug for PinnedServerVerifier {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.write_str("PinnedServerVerifier")
    }
}

impl ServerCertVerifier for PinnedServerVerifier {
    fn verify_server_cert(
        &self,
        end_entity: &CertificateDer<'_>,
        _intermediates: &[CertificateDer<'_>],
        _server_name: &ServerName<'_>,
        _ocsp: &[u8],
        _now: UnixTime,
    ) -> Result<ServerCertVerified, rustls::Error> {
        if fingerprint(end_entity.as_ref()) == self.expected_fp {
            Ok(ServerCertVerified::assertion())
        } else {
            Err(rustls::Error::InvalidCertificate(
                rustls::CertificateError::ApplicationVerificationFailure,
            ))
        }
    }

    fn verify_tls12_signature(
        &self,
        message: &[u8],
        cert: &CertificateDer<'_>,
        dss: &DigitallySignedStruct,
    ) -> Result<HandshakeSignatureValid, rustls::Error> {
        verify_tls12_signature(message, cert, dss, &self.algs)
    }

    fn verify_tls13_signature(
        &self,
        message: &[u8],
        cert: &CertificateDer<'_>,
        dss: &DigitallySignedStruct,
    ) -> Result<HandshakeSignatureValid, rustls::Error> {
        verify_tls13_signature(message, cert, dss, &self.algs)
    }

    fn supported_verify_schemes(&self) -> Vec<SignatureScheme> {
        self.algs.supported_schemes()
    }
}

struct PinnedClientVerifier {
    trusted: TrustedSet,
    algs: WebPkiSupportedAlgorithms,
    empty_subjects: Vec<DistinguishedName>,
}

impl std::fmt::Debug for PinnedClientVerifier {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.write_str("PinnedClientVerifier")
    }
}

impl ClientCertVerifier for PinnedClientVerifier {
    fn root_hint_subjects(&self) -> &[DistinguishedName] {
        &self.empty_subjects
    }

    fn verify_client_cert(
        &self,
        end_entity: &CertificateDer<'_>,
        _intermediates: &[CertificateDer<'_>],
        _now: UnixTime,
    ) -> Result<ClientCertVerified, rustls::Error> {
        let fp = fingerprint(end_entity.as_ref());
        if self.trusted.lock().unwrap().contains(&fp) {
            Ok(ClientCertVerified::assertion())
        } else {
            Err(rustls::Error::InvalidCertificate(
                rustls::CertificateError::ApplicationVerificationFailure,
            ))
        }
    }

    fn verify_tls12_signature(
        &self,
        message: &[u8],
        cert: &CertificateDer<'_>,
        dss: &DigitallySignedStruct,
    ) -> Result<HandshakeSignatureValid, rustls::Error> {
        verify_tls12_signature(message, cert, dss, &self.algs)
    }

    fn verify_tls13_signature(
        &self,
        message: &[u8],
        cert: &CertificateDer<'_>,
        dss: &DigitallySignedStruct,
    ) -> Result<HandshakeSignatureValid, rustls::Error> {
        verify_tls13_signature(message, cert, dss, &self.algs)
    }

    fn supported_verify_schemes(&self) -> Vec<SignatureScheme> {
        self.algs.supported_schemes()
    }
}

// ----- config construction ----------------------------------------------

fn cert_and_key(identity: &Identity) -> (Vec<CertificateDer<'static>>, PrivateKeyDer<'static>) {
    let cert = CertificateDer::from(identity.cert_der.clone());
    let key = PrivateKeyDer::Pkcs8(PrivatePkcs8KeyDer::from(identity.key_der.clone()));
    (vec![cert], key)
}

fn server_config(identity: &Identity, trusted: TrustedSet) -> AppResult<ServerConfig> {
    let provider = Arc::new(rustls::crypto::ring::default_provider());
    let verifier = Arc::new(PinnedClientVerifier {
        trusted,
        algs: ring_algs(),
        empty_subjects: Vec::new(),
    });
    let (certs, key) = cert_and_key(identity);
    ServerConfig::builder_with_provider(provider)
        .with_safe_default_protocol_versions()
        .map_err(|e| AppError::msg(format!("tls server versions: {e}")))?
        .with_client_cert_verifier(verifier)
        .with_single_cert(certs, key)
        .map_err(|e| AppError::msg(format!("tls server cert: {e}")))
}

fn client_config(identity: &Identity, expected_fp: &str) -> AppResult<ClientConfig> {
    let provider = Arc::new(rustls::crypto::ring::default_provider());
    let verifier = Arc::new(PinnedServerVerifier {
        expected_fp: expected_fp.to_string(),
        algs: ring_algs(),
    });
    let (certs, key) = cert_and_key(identity);
    ClientConfig::builder_with_provider(provider)
        .with_safe_default_protocol_versions()
        .map_err(|e| AppError::msg(format!("tls client versions: {e}")))?
        .dangerous()
        .with_custom_certificate_verifier(verifier)
        .with_client_auth_cert(certs, key)
        .map_err(|e| AppError::msg(format!("tls client cert: {e}")))
}

// ----- connect / accept --------------------------------------------------

/// Dial a peer at `tcp`, pinning its certificate to `expected_fp`, and
/// complete the application hello exchange.
pub fn connect(
    tcp: TcpStream,
    identity: &Identity,
    expected_fp: &str,
    self_id: &str,
    self_name: &str,
) -> AppResult<Session> {
    let config = client_config(identity, expected_fp)?;
    let server_name = ServerName::try_from("chronosity.local".to_string())
        .map_err(|_| AppError::msg("invalid server name"))?;
    let conn = ClientConnection::new(Arc::new(config), server_name)
        .map_err(|e| AppError::msg(format!("tls client: {e}")))?;
    let mut stream: Box<dyn ReadWrite + Send> = Box::new(StreamOwned::new(conn, tcp));

    write_hello(&mut stream, identity, self_id, self_name)?;
    let peer = read_hello(&mut stream)?;
    if peer.fingerprint != expected_fp {
        return Err(AppError::msg("peer fingerprint mismatch"));
    }
    Ok(Session {
        peer_id: peer.device_id,
        peer_name: peer.name,
        peer_fingerprint: peer.fingerprint,
        stream,
    })
}

/// Accept an inbound peer connection, requiring its certificate fingerprint
/// to be in the trusted set, and complete the hello exchange.
pub fn accept(
    tcp: TcpStream,
    identity: &Identity,
    trusted: TrustedSet,
    self_id: &str,
    self_name: &str,
) -> AppResult<Session> {
    let config = server_config(identity, trusted.clone())?;
    let conn = ServerConnection::new(Arc::new(config))
        .map_err(|e| AppError::msg(format!("tls server: {e}")))?;
    let mut stream: Box<dyn ReadWrite + Send> = Box::new(StreamOwned::new(conn, tcp));

    let peer = read_hello(&mut stream)?;
    if !trusted.lock().unwrap().contains(&peer.fingerprint) {
        return Err(AppError::msg("peer not trusted"));
    }
    write_hello(&mut stream, identity, self_id, self_name)?;
    Ok(Session {
        peer_id: peer.device_id,
        peer_name: peer.name,
        peer_fingerprint: peer.fingerprint,
        stream,
    })
}

fn write_hello(
    stream: &mut Box<dyn ReadWrite + Send>,
    identity: &Identity,
    self_id: &str,
    self_name: &str,
) -> AppResult<()> {
    let hello = Hello {
        device_id: self_id.to_string(),
        name: self_name.to_string(),
        fingerprint: identity.fingerprint.clone(),
        proto: PROTO_VERSION,
    };
    let bytes = serde_json::to_vec(&hello)?;
    write_frame(stream, &bytes)
}

fn read_hello(stream: &mut Box<dyn ReadWrite + Send>) -> AppResult<Hello> {
    let bytes = read_frame(stream)?;
    let hello: Hello = serde_json::from_slice(&bytes)?;
    if hello.device_id.is_empty() {
        return Err(AppError::msg("empty peer id"));
    }
    Ok(hello)
}

// ----- length-prefixed framing -------------------------------------------

pub fn write_frame<W: Write>(w: &mut W, bytes: &[u8]) -> AppResult<()> {
    let len = bytes.len() as u32;
    w.write_all(&len.to_be_bytes())?;
    w.write_all(bytes)?;
    w.flush()?;
    Ok(())
}

pub fn read_frame<R: Read>(r: &mut R) -> AppResult<Vec<u8>> {
    let mut len_buf = [0u8; 4];
    r.read_exact(&mut len_buf)?;
    let len = u32::from_be_bytes(len_buf);
    if len > MAX_FRAME {
        return Err(AppError::msg("frame too large"));
    }
    let mut buf = vec![0u8; len as usize];
    r.read_exact(&mut buf)?;
    Ok(buf)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::net::{TcpListener, TcpStream};
    use std::path::PathBuf;

    fn identity(tag: &str) -> Identity {
        let dir = std::env::temp_dir().join(format!(
            "chronosity-sess-{}-{}-{}",
            tag,
            std::process::id(),
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .unwrap()
                .as_nanos()
        ));
        Identity::load_or_create(&PathBuf::from(dir)).unwrap()
    }

    fn trusted_of(fps: &[&str]) -> TrustedSet {
        Arc::new(Mutex::new(fps.iter().map(|s| s.to_string()).collect()))
    }

    #[test]
    fn mutual_tls_handshake_succeeds_when_trusted() {
        let server_id = identity("srv");
        let client_id = identity("cli");
        let server_fp = server_id.fingerprint.clone();
        let client_fp = client_id.fingerprint.clone();

        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let addr = listener.local_addr().unwrap();

        let trusted = trusted_of(&[&client_fp]);
        let srv = server_id.clone();
        let handle = std::thread::spawn(move || {
            let (tcp, _) = listener.accept().unwrap();
            accept(tcp, &srv, trusted, "server-device", "Server")
        });

        let tcp = TcpStream::connect(addr).unwrap();
        let mut client_session =
            connect(tcp, &client_id, &server_fp, "client-device", "Client").unwrap();
        let mut server_session = handle.join().unwrap().unwrap();

        assert_eq!(client_session.peer_id, "server-device");
        assert_eq!(server_session.peer_id, "client-device");

        // The encrypted channel carries application frames both ways.
        client_session.send_frame(b"ping").unwrap();
        assert_eq!(server_session.recv_frame().unwrap(), b"ping");
        server_session.send_frame(b"pong").unwrap();
        assert_eq!(client_session.recv_frame().unwrap(), b"pong");
    }

    #[test]
    fn handshake_fails_when_client_untrusted() {
        let server_id = identity("srv2");
        let client_id = identity("cli2");
        let server_fp = server_id.fingerprint.clone();

        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let addr = listener.local_addr().unwrap();

        // Server trusts nobody -> client cert is rejected during TLS.
        let trusted = trusted_of(&[]);
        let srv = server_id.clone();
        let handle = std::thread::spawn(move || {
            let (tcp, _) = listener.accept().unwrap();
            accept(tcp, &srv, trusted, "server-device", "Server")
        });

        let tcp = TcpStream::connect(addr).unwrap();
        let client_res = connect(tcp, &client_id, &server_fp, "client-device", "Client");
        let server_res = handle.join().unwrap();
        assert!(client_res.is_err() || server_res.is_err());
    }

    #[test]
    fn handshake_fails_on_server_fingerprint_mismatch() {
        let server_id = identity("srv3");
        let client_id = identity("cli3");
        let client_fp = client_id.fingerprint.clone();

        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let addr = listener.local_addr().unwrap();

        let trusted = trusted_of(&[&client_fp]);
        let srv = server_id.clone();
        let handle = std::thread::spawn(move || {
            let (tcp, _) = listener.accept().unwrap();
            let _ = accept(tcp, &srv, trusted, "server-device", "Server");
        });

        // Client pins the WRONG fingerprint for the server.
        let tcp = TcpStream::connect(addr).unwrap();
        let res = connect(tcp, &client_id, "deadbeef", "client-device", "Client");
        assert!(res.is_err());
        let _ = handle.join();
    }
}
