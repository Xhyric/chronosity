import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ChevronRight,
  Folder,
  File as FileIcon,
  Search,
  List as ListIcon,
  LayoutGrid,
  RefreshCw,
  Home,
  FolderOpen,
} from "lucide-react";
import { useMemo } from "react";
import { listDirectory, listSyncRoots, rescanSyncRoot } from "@/lib/api";
import { useAppStore } from "@/lib/store";
import type { DirEntry } from "@/lib/types";
import { cn, formatBytes, formatTimestamp } from "@/lib/utils";
import { StatusIcon } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Inspector } from "@/components/Inspector";

export function BrowseView() {
  const activeSyncRootId = useAppStore((s) => s.activeSyncRootId);
  const currentPath = useAppStore((s) => s.currentPath);
  const setCurrentPath = useAppStore((s) => s.setCurrentPath);
  const selectedRelPath = useAppStore((s) => s.selectedRelPath);
  const setSelected = useAppStore((s) => s.setSelected);
  const viewMode = useAppStore((s) => s.viewMode);
  const setViewMode = useAppStore((s) => s.setViewMode);
  const search = useAppStore((s) => s.search);
  const setSearch = useAppStore((s) => s.setSearch);
  const setActiveSyncRoot = useAppStore((s) => s.setActiveSyncRoot);
  const qc = useQueryClient();

  const { data: roots = [] } = useQuery({
    queryKey: ["sync-roots"],
    queryFn: listSyncRoots,
  });
  const activeRoot = roots.find((r) => r.id === activeSyncRootId);

  const { data: listing, isLoading, isError, error } = useQuery({
    queryKey: ["listing", activeSyncRootId, currentPath],
    queryFn: () => listDirectory(activeSyncRootId!, currentPath),
    enabled: activeSyncRootId != null,
  });

  const entries = useMemo(() => {
    const all = listing?.entries ?? [];
    const filtered = search
      ? all.filter((e) =>
          e.name.toLowerCase().includes(search.toLowerCase())
        )
      : all;
    return [...filtered].sort((a, b) => {
      if (a.isDir !== b.isDir) return a.isDir ? -1 : 1;
      return a.name.localeCompare(b.name, undefined, { numeric: true });
    });
  }, [listing, search]);

  const crumbs = useMemo(() => {
    const parts = currentPath ? currentPath.split("/").filter(Boolean) : [];
    const acc: { label: string; path: string }[] = [];
    let running = "";
    for (const p of parts) {
      running = running ? `${running}/${p}` : p;
      acc.push({ label: p, path: running });
    }
    return acc;
  }, [currentPath]);

  function openEntry(entry: DirEntry) {
    if (entry.isDir) {
      setCurrentPath(entry.relPath);
    } else {
      setSelected(entry.relPath);
    }
  }

  if (activeSyncRootId == null) {
    return <EmptyState />;
  }

  return (
    <div className="flex h-full min-w-0 flex-1">
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Toolbar */}
        <div className="flex items-center gap-2 border-b border-border px-4 py-2.5">
          <div className="flex min-w-0 flex-1 items-center gap-1 text-sm">
            <button
              onClick={() => setCurrentPath("")}
              className="flex items-center gap-1.5 rounded px-1.5 py-1 text-muted-foreground hover:bg-muted/60 hover:text-foreground"
            >
              <Home className="size-4" />
              <span className="font-medium text-foreground">
                {activeRoot?.label ?? "Folder"}
              </span>
            </button>
            {crumbs.map((c) => (
              <span key={c.path} className="flex items-center gap-1">
                <ChevronRight className="size-3.5 text-muted-foreground" />
                <button
                  onClick={() => setCurrentPath(c.path)}
                  className="truncate rounded px-1.5 py-1 text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                >
                  {c.label}
                </button>
              </span>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search"
                className="h-8 w-44 rounded-md border border-border bg-background pl-8 pr-2 text-sm outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-ring/50"
              />
            </div>
            <div className="flex rounded-md border border-border">
              <button
                onClick={() => setViewMode("list")}
                className={cn(
                  "rounded-l-md p-1.5",
                  viewMode === "list"
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <ListIcon className="size-4" />
              </button>
              <button
                onClick={() => setViewMode("grid")}
                className={cn(
                  "rounded-r-md p-1.5",
                  viewMode === "grid"
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <LayoutGrid className="size-4" />
              </button>
            </div>
            <Button
              variant="ghost"
              size="icon"
              title="Rescan folder"
              onClick={async () => {
                await rescanSyncRoot(activeSyncRootId);
                await qc.invalidateQueries({ queryKey: ["listing"] });
                await qc.invalidateQueries({ queryKey: ["sync-stats"] });
              }}
            >
              <RefreshCw className="size-4" />
            </Button>
          </div>
        </div>

        {/* Listing */}
        <div className="min-h-0 flex-1 overflow-y-auto">
          {isLoading ? (
            <div className="p-8 text-center text-sm text-muted-foreground">
              Loading…
            </div>
          ) : isError ? (
            <div className="p-8 text-center text-sm text-destructive">
              {String(error)}
            </div>
          ) : entries.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 p-16 text-center">
              <FolderOpen className="size-10 text-muted-foreground/50" />
              <p className="text-sm text-muted-foreground">
                {search ? "No matches." : "This folder is empty."}
              </p>
            </div>
          ) : viewMode === "list" ? (
            <ListView
              entries={entries}
              selected={selectedRelPath}
              onOpen={openEntry}
              onSelect={setSelected}
            />
          ) : (
            <GridView
              entries={entries}
              selected={selectedRelPath}
              onOpen={openEntry}
              onSelect={setSelected}
            />
          )}
        </div>
      </div>

      <Inspector
        syncRootId={activeSyncRootId}
        relPath={selectedRelPath}
        onClose={() => setSelected(null)}
        onClear={() => setActiveSyncRoot(activeSyncRootId)}
      />
    </div>
  );
}

function ListView({
  entries,
  selected,
  onOpen,
  onSelect,
}: {
  entries: DirEntry[];
  selected: string | null;
  onOpen: (e: DirEntry) => void;
  onSelect: (p: string) => void;
}) {
  return (
    <table className="w-full text-sm">
      <thead className="sticky top-0 z-10 bg-background">
        <tr className="border-b border-border text-left text-xs text-muted-foreground">
          <th className="w-8 py-2 pl-4"></th>
          <th className="py-2 font-medium">Name</th>
          <th className="w-28 py-2 font-medium">Size</th>
          <th className="w-40 py-2 font-medium">Modified</th>
          <th className="w-32 py-2 pr-4 font-medium">Status</th>
        </tr>
      </thead>
      <tbody>
        {entries.map((e) => (
          <tr
            key={e.relPath}
            onClick={() => onSelect(e.relPath)}
            onDoubleClick={() => onOpen(e)}
            className={cn(
              "cursor-default border-b border-border/50 transition-colors",
              selected === e.relPath ? "bg-primary/10" : "hover:bg-muted/40"
            )}
          >
            <td className="py-2 pl-4">
              {e.isDir ? (
                <Folder className="size-4 text-primary" />
              ) : (
                <FileIcon className="size-4 text-muted-foreground" />
              )}
            </td>
            <td className="max-w-0 truncate py-2 pr-4 font-medium">
              {e.name}
            </td>
            <td className="py-2 text-muted-foreground">
              {e.isDir
                ? e.childCount != null
                  ? `${e.childCount} item${e.childCount === 1 ? "" : "s"}`
                  : "—"
                : formatBytes(e.size)}
            </td>
            <td className="py-2 text-muted-foreground">
              {formatTimestamp(e.modifiedMs)}
            </td>
            <td className="py-2 pr-4">
              <StatusIcon status={e.status} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function GridView({
  entries,
  selected,
  onOpen,
  onSelect,
}: {
  entries: DirEntry[];
  selected: string | null;
  onOpen: (e: DirEntry) => void;
  onSelect: (p: string) => void;
}) {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(128px,1fr))] gap-2 p-4">
      {entries.map((e) => (
        <button
          key={e.relPath}
          onClick={() => onSelect(e.relPath)}
          onDoubleClick={() => onOpen(e)}
          className={cn(
            "flex flex-col items-center gap-2 rounded-lg border border-transparent p-3 text-center transition-colors",
            selected === e.relPath
              ? "border-primary/40 bg-primary/10"
              : "hover:bg-muted/40"
          )}
        >
          <div className="relative">
            {e.isDir ? (
              <Folder className="size-12 text-primary" />
            ) : (
              <FileIcon className="size-12 text-muted-foreground" />
            )}
            <div className="absolute -bottom-1 -right-1">
              <StatusIcon status={e.status} />
            </div>
          </div>
          <span className="line-clamp-2 w-full break-words text-xs">
            {e.name}
          </span>
        </button>
      ))}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
      <div className="flex size-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
        <FolderOpen className="size-8" />
      </div>
      <h2 className="text-lg font-semibold">No folder selected</h2>
      <p className="max-w-sm text-sm text-muted-foreground">
        Add a sync folder from the sidebar to browse and synchronize files
        across your devices.
      </p>
    </div>
  );
}
