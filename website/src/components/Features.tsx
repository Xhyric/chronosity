import {
  FolderSync,
  Lock,
  MonitorSmartphone,
  RefreshCw,
  Wifi,
  Zap,
} from "lucide-react";

const FEATURES = [
  {
    icon: Wifi,
    title: "LAN-only sync",
    description:
      "Devices discover each other on your local network and transfer files directly. Your data never passes through our servers.",
  },
  {
    icon: Lock,
    title: "Pairing & encryption",
    description:
      "Trust devices explicitly by fingerprint. Every connection uses mutual TLS with pinned certificates.",
  },
  {
    icon: FolderSync,
    title: "Multiple sync folders",
    description:
      "Sync Documents, Projects, or any folder tree. Control which paired devices receive each folder.",
  },
  {
    icon: RefreshCw,
    title: "Always-on background sync",
    description:
      "Edits are detected within seconds. Peers reconnect automatically after sleep, wake, or brief network drops.",
  },
  {
    icon: Zap,
    title: "Conflicts never block you",
    description:
      "Simultaneous offline edits resolve automatically — newest file wins, with a .conflict copy saved for safety.",
  },
  {
    icon: MonitorSmartphone,
    title: "Premium file manager",
    description:
      "Browse, search, and inspect sync status in a clean dashboard built for daily use — not a tray icon afterthought.",
  },
];

export function Features() {
  return (
    <section id="features" className="border-t border-border bg-card/20 py-20">
      <div className="mx-auto max-w-6xl px-6">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">
            Built for real work across your machines
          </h2>
          <p className="mt-3 text-muted-foreground">
            Dropbox-style convenience, without handing your files to a third
            party. Chronosity is local-first by design.
          </p>
        </div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <article
                key={feature.title}
                className="rounded-xl border border-border bg-card/50 p-5 transition-colors hover:border-primary/30 hover:bg-card/80"
              >
                <div className="mb-3 flex size-10 items-center justify-center rounded-lg bg-primary/15 text-primary">
                  <Icon className="size-5" />
                </div>
                <h3 className="text-sm font-medium">{feature.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {feature.description}
                </p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
