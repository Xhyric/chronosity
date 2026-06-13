export interface DownloadAsset {
  label: string;
  url: string;
  filename: string;
  sizeBytes?: number | null;
}

export interface PlatformRelease {
  label: string;
  arch: string;
  minOs: string;
  primary: DownloadAsset;
  alternatives: DownloadAsset[];
}

export interface ReleaseManifest {
  version: string;
  releasedAt: string;
  releaseNotes: string;
  platforms: Record<string, PlatformRelease>;
}

export type DetectedOs = "windows" | "macos" | "linux" | "unknown";

export function detectOs(): DetectedOs {
  if (typeof navigator === "undefined") return "unknown";
  const ua = navigator.userAgent.toLowerCase();
  const platform = (navigator.platform || "").toLowerCase();

  if (ua.includes("win") || platform.includes("win")) return "windows";
  if (ua.includes("mac") || platform.includes("mac")) return "macos";
  if (ua.includes("linux") || platform.includes("linux")) return "linux";
  return "unknown";
}

export function platformKeyForOs(os: DetectedOs): string | null {
  switch (os) {
    case "windows":
      return "windows-x64";
    case "linux":
      return "linux-x64";
    case "macos":
      // Prefer universal build when available.
      return "macos-universal";
    default:
      return null;
  }
}

export async function fetchManifest(): Promise<ReleaseManifest> {
  const res = await fetch("/downloads/manifest.json");
  if (!res.ok) throw new Error("Could not load release manifest");
  return res.json();
}

export function platformEntries(
  manifest: ReleaseManifest
): [string, PlatformRelease][] {
  return Object.entries(manifest.platforms);
}
