import { invoke } from "@tauri-apps/api/core";
import { open } from "@tauri-apps/plugin-dialog";
import type {
  ActivityItem,
  DeviceInfo,
  DirListing,
  FileMeta,
  IdentityInfo,
  LicenseStatus,
  Settings,
  SyncRoot,
  SyncStats,
} from "./types";

export async function pickFolder(): Promise<string | null> {
  const selected = await open({
    directory: true,
    multiple: false,
    title: "Choose a folder to sync",
  });
  if (typeof selected === "string") return selected;
  return null;
}

export async function listSyncRoots(): Promise<SyncRoot[]> {
  return invoke("list_sync_roots");
}

export async function addSyncRoot(
  path: string,
  label?: string
): Promise<SyncRoot> {
  return invoke("add_sync_root", { path, label: label ?? null });
}

export async function removeSyncRoot(id: number): Promise<void> {
  return invoke("remove_sync_root", { id });
}

export async function listDirectory(
  syncRootId: number,
  relPath: string
): Promise<DirListing> {
  return invoke("list_directory", { syncRootId, relPath });
}

export async function getFileMetadata(
  syncRootId: number,
  relPath: string
): Promise<FileMeta> {
  return invoke("get_file_metadata", { syncRootId, relPath });
}

export async function getSyncStats(syncRootId: number): Promise<SyncStats> {
  return invoke("get_sync_stats", { syncRootId });
}

export async function listDevices(): Promise<DeviceInfo[]> {
  return invoke("list_devices");
}

export async function listActivity(limit = 100): Promise<ActivityItem[]> {
  return invoke("list_activity", { limit });
}

export async function rescanSyncRoot(syncRootId: number): Promise<void> {
  return invoke("rescan_sync_root", { syncRootId });
}

export async function getIdentity(): Promise<IdentityInfo> {
  return invoke("get_identity");
}

export async function pairDevice(deviceId: string): Promise<void> {
  return invoke("pair_device", { deviceId });
}

export async function unpairDevice(deviceId: string): Promise<void> {
  return invoke("unpair_device", { deviceId });
}

export async function getSettings(): Promise<Settings> {
  return invoke("get_settings");
}

export async function saveSettings(settings: Settings): Promise<void> {
  return invoke("save_settings", { settings });
}

export async function listFolderMembers(
  syncRootId: number
): Promise<string[]> {
  return invoke("list_folder_members", { syncRootId });
}

export async function setFolderMember(
  syncRootId: number,
  deviceId: string,
  member: boolean
): Promise<void> {
  return invoke("set_folder_member", { syncRootId, deviceId, member });
}

export async function activateLicense(licenseKey: string): Promise<void> {
  return invoke("activate_license", { licenseKey });
}

export async function getLicenseStatus(): Promise<LicenseStatus> {
  return invoke("get_license_status");
}
