import { create } from "zustand";

export type ViewId =
  | "browse"
  | "devices"
  | "activity"
  | "settings"
  | "guide"
  | "license";
export type ViewMode = "list" | "grid";

interface AppState {
  view: ViewId;
  setView: (v: ViewId) => void;

  activeSyncRootId: number | null;
  setActiveSyncRoot: (id: number | null) => void;

  currentPath: string;
  setCurrentPath: (p: string) => void;

  selectedRelPath: string | null;
  setSelected: (p: string | null) => void;

  viewMode: ViewMode;
  setViewMode: (m: ViewMode) => void;

  search: string;
  setSearch: (s: string) => void;
}

export const useAppStore = create<AppState>((set) => ({
  view: "browse",
  setView: (view) => set({ view }),

  activeSyncRootId: null,
  setActiveSyncRoot: (activeSyncRootId) =>
    set({ activeSyncRootId, currentPath: "", selectedRelPath: null }),

  currentPath: "",
  setCurrentPath: (currentPath) => set({ currentPath, selectedRelPath: null }),

  selectedRelPath: null,
  setSelected: (selectedRelPath) => set({ selectedRelPath }),

  viewMode: "list",
  setViewMode: (viewMode) => set({ viewMode }),

  search: "",
  setSearch: (search) => set({ search }),
}));
