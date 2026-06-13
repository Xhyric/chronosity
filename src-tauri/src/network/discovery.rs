use std::net::IpAddr;

use mdns_sd::{ServiceDaemon, ServiceInfo};

use crate::error::{AppError, AppResult};

pub const SERVICE_TYPE: &str = "_chronosity._tcp.local.";

/// Advertise this device on the local network via mDNS.
pub fn advertise(
    daemon: &ServiceDaemon,
    device_id: &str,
    name: &str,
    fingerprint: &str,
    port: u16,
) -> AppResult<()> {
    let host_name = format!("{}.local.", sanitize(device_id));
    let properties = [
        ("id", device_id),
        ("name", name),
        ("fp", fingerprint),
        ("v", "1"),
    ];
    let service = ServiceInfo::new(
        SERVICE_TYPE,
        device_id,
        &host_name,
        "",
        port,
        &properties[..],
    )
    .map_err(|e| AppError::msg(format!("mdns service info: {e}")))?
    .enable_addr_auto();

    daemon
        .register(service)
        .map_err(|e| AppError::msg(format!("mdns register: {e}")))?;
    Ok(())
}

pub struct ResolvedPeer {
    pub device_id: String,
    pub name: String,
    pub fingerprint: String,
    pub addrs: Vec<IpAddr>,
    pub port: u16,
}

/// Extract Chronosity peer details from a resolved mDNS service.
pub fn parse_resolved(info: &ServiceInfo) -> Option<ResolvedPeer> {
    let device_id = info.get_property_val_str("id")?.to_string();
    if device_id.is_empty() {
        return None;
    }
    let name = info
        .get_property_val_str("name")
        .unwrap_or("Unknown device")
        .to_string();
    let fingerprint = info.get_property_val_str("fp").unwrap_or("").to_string();
    let addrs: Vec<IpAddr> = info.get_addresses().iter().copied().collect();
    Some(ResolvedPeer {
        device_id,
        name,
        fingerprint,
        addrs,
        port: info.get_port(),
    })
}

/// Map an mDNS fullname like "<id>._chronosity._tcp.local." back to its id.
pub fn instance_from_fullname(fullname: &str) -> Option<String> {
    let suffix = format!(".{SERVICE_TYPE}");
    fullname
        .strip_suffix(&suffix)
        .map(|s| s.to_string())
        .filter(|s| !s.is_empty())
}

fn sanitize(s: &str) -> String {
    s.chars()
        .map(|c| if c.is_ascii_alphanumeric() { c } else { '-' })
        .collect()
}
