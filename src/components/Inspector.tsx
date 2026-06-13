import { useQuery } from "@tanstack/react-query";
import { File as FileIcon, Folder, X } from "lucide-react";
import { getFileMetadata, getSyncStats } from "@/lib/api";
import { formatBytes, formatTimestamp } from "@/lib/utils";
import { StatusLabel } from "./StatusBadge";

export function Inspector({
  syncRootId,
  relPath,
  onClose,
}: {
  syncRootId: number;
  relPath: string | null;
  onClose: () => void;
  onClear?: () => void;
}) {
  const { data: meta } = useQuery({
    queryKey: ["file-meta", syncRootId, relPath],
    queryFn: () => getFileMetadata(syncRootId, relPath!),
    enabled: relPath != null,
  });

  const { data: stats } = useQuery({
    queryKey: ["sync-stats", syncRootId],
    queryFn: () => getSyncStats(syncRootId),
    refetchInterval: 5000,
  });

  return (
    <aside className="hidden w-72 shrink-0 flex-col border-l border-border bg-card/30 lg:flex">
      {relPath && meta ? (
        <>
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <span className="text-sm font-medium">Details</span>
            <button
              onClick={onClose}
              className="rounded p-1 text-muted-foreground hover:bg-muted/60 hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-4 py-4">
            <div className="flex flex-col items-center gap-2 pb-4 text-center">
              {meta.isDir ? (
                <Folder className="size-12 text-primary" />
              ) : (
                <FileIcon className="size-12 text-muted-foreground" />
              )}
              <span className="break-all text-sm font-medium">{meta.name}</span>
              <StatusLabel status={meta.status} />
            </div>

            <dl className="space-y-3 border-t border-border pt-4 text-sm">
              <Row label="Type" value={meta.isDir ? "Folder" : "File"} />
              {!meta.isDir && (
                <Row label="Size" value={formatBytes(meta.size)} />
              )}
              <Row label="Modified" value={formatTimestamp(meta.modifiedMs)} />
              <Row label="Created" value={formatTimestamp(meta.createdMs)} />
              <Row
                label="Last synced"
                value={formatTimestamp(meta.lastSyncedMs)}
              />
              {meta.contentHash && (
                <Row
                  label="Content hash"
                  value={
                    <span className="break-all font-mono text-[11px]">
                      {meta.contentHash.slice(0, 24)}…
                    </span>
                  }
                />
              )}
              {meta.versionVector && (
                <div>
                  <dt className="mb-1 text-xs text-muted-foreground">
                    Version vector
                  </dt>
                  <dd className="space-y-0.5">
                    {Object.entries(meta.versionVector).map(([dev, v]) => (
                      <div
                        key={dev}
                        className="flex justify-between font-mono text-[11px] text-muted-foreground"
                      >
                        <span className="truncate">{dev.slice(0, 12)}</span>
                        <span>v{v}</span>
                      </div>
                    ))}
                  </dd>
                </div>
              )}
            </dl>
          </div>
        </>
      ) : (
        <>
          <div className="border-b border-border px-4 py-3">
            <span className="text-sm font-medium">Folder summary</span>
          </div>
          <div className="px-4 py-4">
            <div className="grid grid-cols-2 gap-2">
              <Stat label="Synced" value={stats?.synced ?? 0} tone="success" />
              <Stat
                label="Pending"
                value={stats?.pending ?? 0}
                tone="warning"
              />
              <Stat
                label="Transferring"
                value={stats?.transferring ?? 0}
                tone="primary"
              />
              <Stat
                label="Conflicts"
                value={stats?.conflicts ?? 0}
                tone="destructive"
              />
            </div>
            <p className="mt-4 text-xs text-muted-foreground">
              Select a file to view its sync details, content hash, and version
              history.
            </p>
          </div>
        </>
      )}
    </aside>
  );
}

function Row({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <dt className="shrink-0 text-xs text-muted-foreground">{label}</dt>
      <dd className="text-right text-xs text-foreground">{value}</dd>
    </div>
  );
}

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: "success" | "warning" | "primary" | "destructive";
}) {
  const toneClass = {
    success: "text-[hsl(var(--success))]",
    warning: "text-[hsl(var(--warning))]",
    primary: "text-primary",
    destructive: "text-destructive",
  }[tone];
  return (
    <div className="rounded-lg border border-border bg-background/50 p-3">
      <div className={`text-xl font-semibold ${toneClass}`}>{value}</div>
      <div className="text-[11px] text-muted-foreground">{label}</div>
    </div>
  );
}
