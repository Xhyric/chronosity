export type SyncStatus =
  | "synced"
  | "pending"
  | "pushing"
  | "pulling"
  | "local"
  | "conflict";

export interface SyncRoot {
  id: number;
  path: string;
  label: string;
  enabled: boolean;
}

export interface DirEntry {
  name: string;
  relPath: string;
  isDir: boolean;
  size: number;
  modifiedMs: number | null;
  status: SyncStatus;
  contentHash: string | null;
  childCount: number | null;
}

export interface DirListing {
  syncRootId: number;
  relPath: string;
  entries: DirEntry[];
}

export interface FileMeta {
  name: string;
  relPath: string;
  isDir: boolean;
  size: number;
  modifiedMs: number | null;
  createdMs: number | null;
  status: SyncStatus;
  contentHash: string | null;
  versionVector: Record<string, number> | null;
  lastSyncedMs: number | null;
}

export interface DeviceInfo {
  id: string;
  name: string;
  online: boolean;
  connected: boolean;
  paired: boolean;
  fingerprint: string | null;
  shortFingerprint: string | null;
  lastSeenMs: number | null;
  pairedAtMs: number | null;
  address: string | null;
}

export interface IdentityInfo {
  deviceId: string;
  name: string;
  fingerprint: string;
  shortFingerprint: string;
  port: number;
}

export interface ActivityItem {
  id: number;
  kind: "transfer" | "conflict" | "connection" | "info" | "error";
  message: string;
  relPath: string | null;
  peer: string | null;
  timestampMs: number;
}

export interface SyncStats {
  synced: number;
  pending: number;
  conflicts: number;
  transferring: number;
}

export interface Settings {
  excludedGlobs: string[];
  bandwidthLimitKbps: number;
}

export interface LicenseStatus {
  activated: boolean;
  key: string | null;
  activatedAtMs: number | null;
}
