import { useEffect } from "react";
import { listen } from "@tauri-apps/api/event";
import { useQueryClient } from "@tanstack/react-query";

interface ChangedPayload {
  syncRootId: number;
}

/**
 * Subscribes to backend sync events and refreshes the relevant queries so
 * the dashboard reflects local filesystem changes in near real time.
 */
export function useSyncEvents() {
  const qc = useQueryClient();

  useEffect(() => {
    const unlistenChanged = listen<ChangedPayload>(
      "chronosity://changed",
      () => {
        qc.invalidateQueries({ queryKey: ["listing"] });
        qc.invalidateQueries({ queryKey: ["sync-stats"] });
        qc.invalidateQueries({ queryKey: ["file-meta"] });
        qc.invalidateQueries({ queryKey: ["activity"] });
      }
    );
    const unlistenDevices = listen("chronosity://devices", () => {
      qc.invalidateQueries({ queryKey: ["devices"] });
      qc.invalidateQueries({ queryKey: ["activity"] });
    });
    return () => {
      unlistenChanged.then((fn) => fn());
      unlistenDevices.then((fn) => fn());
    };
  }, [qc]);
}
