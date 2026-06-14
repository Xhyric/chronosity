import { useAppStore } from "@/lib/store";
import { Sidebar } from "@/components/Sidebar";
import { BrowseView } from "@/views/BrowseView";
import { DevicesView } from "@/views/DevicesView";
import { ActivityView } from "@/views/ActivityView";
import { SettingsView } from "@/views/SettingsView";
import { ConnectionGuideView } from "@/views/ConnectionGuideView";
import LicenseView from "@/views/LicenseView";
import { useSyncEvents } from "@/hooks/useSyncEvents";

export default function App() {
  const view = useAppStore((s) => s.view);
  useSyncEvents();

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-background text-foreground">
      <Sidebar />
      <main className="flex min-w-0 flex-1 flex-col">
        {view === "browse" && <BrowseView />}
        {view === "devices" && <DevicesView />}
        {view === "activity" && <ActivityView />}
        {view === "settings" && <SettingsView />}
        {view === "guide" && <ConnectionGuideView />}
        {view === "license" && <LicenseView />}
      </main>
    </div>
  );
}
