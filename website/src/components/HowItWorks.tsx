import { FolderPlus, Link2, MonitorSmartphone } from "lucide-react";

const STEPS = [
  {
    icon: MonitorSmartphone,
    step: "1",
    title: "Install on each device",
    description:
      "Download Chronosity for Windows, macOS, or Linux and run the installer on every machine you want in your mesh.",
  },
  {
    icon: FolderPlus,
    step: "2",
    title: "Add the same sync folders",
    description:
      "Pick folders to keep in sync — Documents, a project directory, or anything else. Use matching folder names on each device.",
  },
  {
    icon: Link2,
    step: "3",
    title: "Pair on your local network",
    description:
      "Open the Devices tab, pair trusted peers on the same Wi‑Fi, and watch files sync automatically in the background.",
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="border-t border-border bg-card/20 py-20">
      <div className="mx-auto max-w-6xl px-6">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">
            Up and running in three steps
          </h2>
          <p className="mt-3 text-muted-foreground">
            No account signup. No cloud upload step. Just install, pair, and
            edit files like you normally would.
          </p>
        </div>

        <ol className="mt-12 grid gap-6 md:grid-cols-3">
          {STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <li
                key={item.step}
                className="relative rounded-xl border border-border bg-card/50 p-6"
              >
                <div className="mb-4 flex items-center gap-3">
                  <span className="flex size-8 items-center justify-center rounded-full bg-primary/15 text-sm font-semibold text-primary">
                    {item.step}
                  </span>
                  <Icon className="size-5 text-primary" />
                </div>
                <h3 className="text-sm font-medium">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {item.description}
                </p>
              </li>
            );
          })}
        </ol>

        <div className="mx-auto mt-10 max-w-3xl rounded-xl border border-border bg-background/60 px-6 py-5 text-sm text-muted-foreground">
          <p>
            <strong className="font-medium text-foreground">Tip:</strong> The
            in-app <em>Connection Guide</em> tab walks through pairing,
            excluded file patterns, share sets, and troubleshooting if devices
            do not discover each other on your network.
          </p>
        </div>
      </div>
    </section>
  );
}
