use std::fs;
use std::path::Path;

use rcgen::{CertificateParams, DistinguishedName, DnType, KeyPair, PKCS_ED25519};

use crate::error::{AppError, AppResult};

/// A device's stable cryptographic identity: a self-signed Ed25519
/// certificate plus its private key. The certificate fingerprint (BLAKE3 of
/// the DER) is what peers pin when pairing.
#[derive(Clone)]
pub struct Identity {
    pub cert_der: Vec<u8>,
    pub key_der: Vec<u8>,
    pub fingerprint: String,
}

impl Identity {
    /// Load the persisted identity from `dir`, generating and saving a new
    /// one on first launch.
    pub fn load_or_create(dir: &Path) -> AppResult<Identity> {
        fs::create_dir_all(dir)?;
        let cert_path = dir.join("cert.der");
        let key_path = dir.join("key.pem");

        if cert_path.exists() && key_path.exists() {
            let cert_der = fs::read(&cert_path)?;
            let key_pem = fs::read_to_string(&key_path)?;
            let key = KeyPair::from_pem(&key_pem)
                .map_err(|e| AppError::msg(format!("invalid identity key: {e}")))?;
            let key_der = key.serialize_der();
            let fingerprint = fingerprint(&cert_der);
            return Ok(Identity {
                cert_der,
                key_der,
                fingerprint,
            });
        }

        let (cert_der, key_pem, key_der) = generate()?;
        fs::write(&cert_path, &cert_der)?;
        fs::write(&key_path, key_pem.as_bytes())?;
        let fingerprint = fingerprint(&cert_der);
        Ok(Identity {
            cert_der,
            key_der,
            fingerprint,
        })
    }

    /// Short, human-comparable form of the fingerprint for pairing checks.
    pub fn short_fingerprint(&self) -> String {
        short_fp(&self.fingerprint)
    }
}

fn generate() -> AppResult<(Vec<u8>, String, Vec<u8>)> {
    let key = KeyPair::generate_for(&PKCS_ED25519)
        .map_err(|e| AppError::msg(format!("key generation failed: {e}")))?;
    let mut params = CertificateParams::new(vec!["chronosity.local".to_string()])
        .map_err(|e| AppError::msg(format!("cert params failed: {e}")))?;
    let mut dn = DistinguishedName::new();
    dn.push(DnType::CommonName, "Chronosity Device");
    params.distinguished_name = dn;

    let cert = params
        .self_signed(&key)
        .map_err(|e| AppError::msg(format!("self-sign failed: {e}")))?;
    let cert_der = cert.der().to_vec();
    let key_pem = key.serialize_pem();
    let key_der = key.serialize_der();
    Ok((cert_der, key_pem, key_der))
}

pub fn fingerprint(cert_der: &[u8]) -> String {
    blake3::hash(cert_der).to_hex().to_string()
}

pub fn short_fp(fp: &str) -> String {
    // Group the first 12 hex chars for readability, e.g. "a1b2 c3d4 e5f6".
    let head: String = fp.chars().take(12).collect();
    head.as_bytes()
        .chunks(4)
        .map(|c| String::from_utf8_lossy(c).to_string())
        .collect::<Vec<_>>()
        .join(" ")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn identity_persists_across_loads() {
        let dir = std::env::temp_dir().join(format!(
            "chronosity-id-{}-{}",
            std::process::id(),
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .unwrap()
                .as_nanos()
        ));
        let a = Identity::load_or_create(&dir).unwrap();
        let b = Identity::load_or_create(&dir).unwrap();
        assert_eq!(a.fingerprint, b.fingerprint);
        assert_eq!(a.cert_der, b.cert_der);
        assert_eq!(a.fingerprint.len(), 64); // BLAKE3 hex
        assert!(!a.short_fingerprint().is_empty());
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn distinct_dirs_get_distinct_identities() {
        let mk = || {
            std::env::temp_dir().join(format!(
                "chronosity-id-{}-{}",
                std::process::id(),
                std::time::SystemTime::now()
                    .duration_since(std::time::UNIX_EPOCH)
                    .unwrap()
                    .as_nanos()
            ))
        };
        let d1 = mk();
        std::thread::sleep(std::time::Duration::from_millis(2));
        let d2 = mk();
        let a = Identity::load_or_create(&d1).unwrap();
        let b = Identity::load_or_create(&d2).unwrap();
        assert_ne!(a.fingerprint, b.fingerprint);
        let _ = std::fs::remove_dir_all(&d1);
        let _ = std::fs::remove_dir_all(&d2);
    }
}
