import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2, FolderPlus, HardDrive, Check } from "lucide-react";
import {
  addSyncRoot,
  getSettings,
  listDevices,
  listFolderMembers,
  listSyncRoots,
  pickFolder,
  removeSyncRoot,
  saveSettings,
  setFolderMember,
} from "@/lib/api";
import type { Settings } from "@/lib/types";
import { Button } from "@/components/ui/button";

export function SettingsView() {
  const qc = useQueryClient();
  const { data: roots = [] } = useQuery({
    queryKey: ["sync-roots"],
    queryFn: listSyncRoots,
  });
  const { data: settings } = useQuery({
    queryKey: ["settings"],
    queryFn: getSettings,
  });

  const [excluded, setExcluded] = useState("");
  const [bandwidth, setBandwidth] = useState("0");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (settings) {
      setExcluded(settings.excludedGlobs.join("\n"));
      setBandwidth(String(settings.bandwidthLimitKbps));
    }
  }, [settings]);

  async function add() {
    const path = await pickFolder();
    if (!path) return;
    await addSyncRoot(path);
    await qc.invalidateQueries({ queryKey: ["sync-roots"] });
  }

  async function remove(id: number) {
    await removeSyncRoot(id);
    await qc.invalidateQueries({ queryKey: ["sync-roots"] });
  }

  async function savePrefs() {
    const next: Settings = {
      excludedGlobs: excluded
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
      bandwidthLimitKbps: Math.max(0, parseInt(bandwidth, 10) || 0),
    };
    await saveSettings(next);
    await qc.invalidateQueries({ queryKey: ["settings"] });
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-6">
      <div className="mb-5">
        <h1 className="text-lg font-semibold">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Manage your sync folders and preferences.
        </p>
      </div>

      <section className="rounded-xl border border-border bg-card/40">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <div>
            <h2 className="text-sm font-medium">Sync folders</h2>
            <p className="text-xs text-muted-foreground">
              Folders Chronosity keeps in sync across your devices.
            </p>
          </div>
          <Button size="sm" variant="secondary" onClick={add}>
            <FolderPlus className="size-3.5" /> Add
          </Button>
        </div>
        <div className="divide-y divide-border">
          {roots.length === 0 ? (
            <div className="px-4 py-8 text-center text-sm text-muted-foreground">
              No folders configured.
            </div>
          ) : (
            roots.map((root) => (
              <div key={root.id} className="px-4 py-3">
                <div className="flex items-center gap-3">
                  <HardDrive className="size-4 text-muted-foreground" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium">
                      {root.label}
                    </div>
                    <div className="truncate text-xs text-muted-foreground">
                      {root.path}
                    </div>
                  </div>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="text-muted-foreground hover:text-destructive"
                    onClick={() => remove(root.id)}
                    title="Remove folder"
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
                <FolderShareSet syncRootId={root.id} />
              </div>
            ))
          )}
        </div>
      </section>

      <section className="mt-4 rounded-xl border border-border bg-card/40">
        <div className="border-b border-border px-4 py-3">
          <h2 className="text-sm font-medium">Preferences</h2>
          <p className="text-xs text-muted-foreground">
            Control which files are excluded and limit upload bandwidth.
          </p>
        </div>
        <div className="space-y-4 px-4 py-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium">
              Excluded patterns
            </label>
            <p className="mb-2 text-xs text-muted-foreground">
              One glob per line (e.g. <code>*.tmp</code>, <code>node_modules</code>).
              Matching files are never indexed or synced.
            </p>
            <textarea
              value={excluded}
              onChange={(e) => setExcluded(e.target.value)}
              spellCheck={false}
              rows={6}
              className="w-full resize-y rounded-lg border border-border bg-background px-3 py-2 font-mono text-xs outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium">
              Upload bandwidth limit (KB/s)
            </label>
            <p className="mb-2 text-xs text-muted-foreground">
              0 means unlimited. Advisory in v1.
            </p>
            <input
              type="number"
              min={0}
              value={bandwidth}
              onChange={(e) => setBandwidth(e.target.value)}
              className="w-40 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </div>
          <div className="flex items-center gap-3">
            <Button size="sm" onClick={savePrefs}>
              Save preferences
            </Button>
            {saved && (
              <span className="flex items-center gap-1 text-xs text-[hsl(var(--success))]">
                <Check className="size-3.5" /> Saved
              </span>
            )}
          </div>
        </div>
      </section>

      <section className="mt-4 rounded-xl border border-border bg-card/40 px-4 py-4">
        <h2 className="text-sm font-medium">About</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Chronosity v0.1.0 — offline-first, LAN-only peer-to-peer file sync.
          No cloud servers are used for synchronization.
        </p>
      </section>
    </div>
  );
}

function FolderShareSet({ syncRootId }: { syncRootId: number }) {
  const qc = useQueryClient();
  const { data: devices = [] } = useQuery({
    queryKey: ["devices"],
    queryFn: listDevices,
  });
  const { data: members = [] } = useQuery({
    queryKey: ["folder-members", syncRootId],
    queryFn: () => listFolderMembers(syncRootId),
  });

  const paired = devices.filter((d) => d.paired);
  if (paired.length === 0) return null;

  async function toggle(deviceId: string, next: boolean) {
    await setFolderMember(syncRootId, deviceId, next);
    await qc.invalidateQueries({ queryKey: ["folder-members", syncRootId] });
  }

  const shareAll = members.length === 0;

  return (
    <div className="mt-2.5 ml-7 rounded-lg border border-border/60 bg-background/40 px-3 py-2">
      <div className="mb-1.5 text-xs font-medium text-muted-foreground">
        Shared with{" "}
        {shareAll && (
          <span className="font-normal">(all paired devices by default)</span>
        )}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {paired.map((d) => {
          const on = members.includes(d.id);
          return (
            <button
              key={d.id}
              onClick={() => toggle(d.id, !on)}
              className={`rounded-md border px-2 py-1 text-xs transition-colors ${
                on
                  ? "border-primary bg-primary/15 text-primary"
                  : "border-border text-muted-foreground hover:bg-muted/40"
              }`}
              title={on ? "Click to stop sharing" : "Click to share"}
            >
              {d.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}
