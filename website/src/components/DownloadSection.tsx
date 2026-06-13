import { useEffect, useState } from "react";
import {
  Apple,
  Download,
  ExternalLink,
  HardDrive,
  Loader2,
  Monitor,
} from "lucide-react";
import {
  detectOs,
  fetchManifest,
  platformEntries,
  platformKeyForOs,
  type DetectedOs,
  type PlatformRelease,
  type ReleaseManifest,
} from "@/lib/downloads";
import { cn } from "@/lib/utils";

const OS_ICON: Record<string, typeof Monitor> = {
  windows: Monitor,
  macos: Apple,
  linux: HardDrive,
};

function osLabel(os: DetectedOs): string {
  switch (os) {
    case "windows":
      return "Windows";
    case "macos":
      return "macOS";
    case "linux":
      return "Linux";
    default:
      return "your device";
  }
}

function PlatformCard({
  id,
  platform,
  highlighted,
}: {
  id: string;
  platform: PlatformRelease;
  highlighted?: boolean;
}) {
  const os = id.startsWith("windows")
    ? "windows"
    : id.startsWith("macos")
      ? "macos"
      : "linux";
  const Icon = OS_ICON[os] ?? Monitor;

  return (
    <article
      className={cn(
        "rounded-xl border bg-card/50 p-5 transition-colors",
        highlighted
          ? "border-primary/50 ring-1 ring-primary/20"
          : "border-border hover:border-primary/25"
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-lg bg-primary/15 text-primary">
            <Icon className="size-5" />
          </div>
          <div>
            <h3 className="text-sm font-medium">
              {platform.label}{" "}
              <span className="text-muted-foreground">({platform.arch})</span>
            </h3>
            <p className="text-xs text-muted-foreground">{platform.minOs}</p>
          </div>
        </div>
        {highlighted && (
          <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-medium text-primary">
            Recommended
          </span>
        )}
      </div>

      <div className="mt-4 space-y-2">
        <a
          href={platform.primary.url}
          download={platform.primary.filename}
          className="flex items-center justify-between rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
        >
          <span className="inline-flex items-center gap-2">
            <Download className="size-4" />
            {platform.primary.label}
          </span>
          <ExternalLink className="size-3.5 opacity-70" />
        </a>

        {platform.alternatives.map((alt) => (
          <a
            key={alt.url}
            href={alt.url}
            download={alt.filename}
            className="flex items-center justify-between rounded-lg border border-border px-4 py-2.5 text-sm text-foreground transition-colors hover:bg-muted/40"
          >
            <span>{alt.label}</span>
            <Download className="size-4 text-muted-foreground" />
          </a>
        ))}
      </div>
    </article>
  );
}

export function DownloadSection() {
  const [manifest, setManifest] = useState<ReleaseManifest | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const detected = detectOs();
  const recommendedKey = platformKeyForOs(detected);
  const recommended = manifest && recommendedKey
    ? manifest.platforms[recommendedKey]
    : null;

  useEffect(() => {
    fetchManifest()
      .then(setManifest)
      .catch(() => setError("Could not load download information."))
      .finally(() => setLoading(false));
  }, []);

  return (
    <section id="download" className="py-20">
      <div className="mx-auto max-w-6xl px-6">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">
            Download Chronosity
          </h2>
          <p className="mt-3 text-muted-foreground">
            Free for personal use. Install on each device you want in your sync
            mesh, then pair them on the same Wi‑Fi network.
          </p>
        </div>

        {loading && (
          <div className="mt-12 flex justify-center text-muted-foreground">
            <Loader2 className="size-6 animate-spin" />
          </div>
        )}

        {error && (
          <p className="mt-12 text-center text-sm text-red-400">{error}</p>
        )}

        {manifest && recommended && recommendedKey && (
          <div className="mx-auto mt-10 max-w-xl rounded-xl border border-primary/30 bg-primary/5 p-6 text-center">
            <p className="text-sm text-muted-foreground">
              Detected {osLabel(detected)}
            </p>
            <a
              href={recommended.primary.url}
              download={recommended.primary.filename}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-3 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
            >
              <Download className="size-4" />
              Download for {osLabel(detected)} — v{manifest.version}
            </a>
            <p className="mt-3 text-xs text-muted-foreground">
              {recommended.primary.filename} · Released{" "}
              {manifest.releasedAt}
            </p>
          </div>
        )}

        {manifest && (
          <>
            <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {platformEntries(manifest).map(([id, platform]) => (
                <PlatformCard
                  key={id}
                  id={id}
                  platform={platform}
                  highlighted={id === recommendedKey}
                />
              ))}
            </div>

            <div className="mx-auto mt-10 max-w-2xl rounded-xl border border-dashed border-border px-5 py-4 text-center text-xs leading-relaxed text-muted-foreground">
              <p className="font-medium text-foreground">Release notes — v{manifest.version}</p>
              <p className="mt-1">{manifest.releaseNotes}</p>
              <p className="mt-3">
                Installers are unsigned in early releases. Your OS may show a
                security prompt — choose &ldquo;Run anyway&rdquo; or allow the
                app in Privacy &amp; Security settings on macOS.
              </p>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
