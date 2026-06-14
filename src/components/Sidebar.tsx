import { useQuery } from "@tanstack/react-query";
import {
  FolderTree,
  MonitorSmartphone,
  Activity,
  Settings,
  BookOpen,
  Plus,
  HardDrive,
  Waves,
  KeyRound,
} from "lucide-react";
import { listSyncRoots, listDevices, pickFolder, addSyncRoot } from "@/lib/api";
import { useAppStore, type ViewId } from "@/lib/store";
import { useQueryClient } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";

const NAV: { id: ViewId; label: string; icon: typeof FolderTree }[] = [
  { id: "browse", label: "Browse", icon: FolderTree },
  { id: "devices", label: "Devices", icon: MonitorSmartphone },
  { id: "activity", label: "Activity", icon: Activity },
  { id: "settings", label: "Settings", icon: Settings },
  { id: "guide", label: "Connection Guide", icon: BookOpen },
  { id: "license", label: "License", icon: KeyRound },
];

export function Sidebar() {
  const view = useAppStore((s) => s.view);
  const setView = useAppStore((s) => s.setView);
  const activeSyncRootId = useAppStore((s) => s.activeSyncRootId);
  const setActiveSyncRoot = useAppStore((s) => s.setActiveSyncRoot);
  const qc = useQueryClient();

  const { data: roots = [] } = useQuery({
    queryKey: ["sync-roots"],
    queryFn: listSyncRoots,
  });

  const { data: devices = [] } = useQuery({
    queryKey: ["devices"],
    queryFn: listDevices,
    refetchInterval: 4000,
  });

  const onlineCount = devices.filter((d) => d.online).length;

  async function handleAddFolder() {
    const path = await pickFolder();
    if (!path) return;
    const root = await addSyncRoot(path);
    await qc.invalidateQueries({ queryKey: ["sync-roots"] });
    setActiveSyncRoot(root.id);
    setView("browse");
  }

  return (
    <aside className="flex h-full w-64 shrink-0 flex-col border-r border-border bg-card/40">
      <div className="flex items-center gap-2.5 px-4 py-4">
        <div className="flex size-8 items-center justify-center rounded-lg bg-primary/15 text-primary">
          <Waves className="size-5" />
        </div>
        <div className="leading-tight">
          <div className="text-sm font-semibold tracking-tight">Chronosity</div>
          <div className="text-[11px] text-muted-foreground">
            {onlineCount > 0
              ? `${onlineCount} device${onlineCount > 1 ? "s" : ""} online`
              : "No peers online"}
          </div>
        </div>
      </div>

      <nav className="px-2">
        {NAV.map((item) => {
          const Icon = item.icon;
          const active = view === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setView(item.id)}
              className={cn(
                "flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm transition-colors",
                active
                  ? "bg-primary/15 text-primary"
                  : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
              )}
            >
              <Icon className="size-4" />
              {item.label}
            </button>
          );
        })}
      </nav>

      <div className="mt-4 flex items-center justify-between px-4">
        <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
          Sync Folders
        </span>
        <button
          onClick={handleAddFolder}
          className="rounded p-1 text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground"
          title="Add a folder to sync"
        >
          <Plus className="size-4" />
        </button>
      </div>

      <div className="mt-1 flex-1 overflow-y-auto px-2 pb-2">
        {roots.length === 0 ? (
          <div className="px-3 py-6 text-center">
            <p className="text-xs text-muted-foreground">
              No folders yet. Add one to start.
            </p>
            <Button
              size="sm"
              variant="secondary"
              className="mt-3"
              onClick={handleAddFolder}
            >
              <Plus className="size-3.5" /> Add folder
            </Button>
          </div>
        ) : (
          roots.map((root) => {
            const active =
              view === "browse" && activeSyncRootId === root.id;
            return (
              <button
                key={root.id}
                onClick={() => {
                  setActiveSyncRoot(root.id);
                  setView("browse");
                }}
                className={cn(
                  "group flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left transition-colors",
                  active
                    ? "bg-muted/70 text-foreground"
                    : "text-muted-foreground hover:bg-muted/40 hover:text-foreground"
                )}
              >
                <HardDrive className="size-4 shrink-0" />
                <span className="flex-1 truncate text-sm">{root.label}</span>
              </button>
            );
          })
        )}
      </div>
    </aside>
  );
}
