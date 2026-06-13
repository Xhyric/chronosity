import { useEffect, useState, type ReactNode } from "react";
import {
  BookOpen,
  FolderPlus,
  Link2,
  MonitorSmartphone,
  FolderTree,
  Activity,
  Settings,
  Wifi,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  Check,
  Circle,
  PartyPopper,
} from "lucide-react";
import { useAppStore, type ViewId } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "chronosity-guide-progress";

interface GuideStep {
  id: string;
  title: string;
  icon: typeof BookOpen;
  content: ReactNode;
  action?: { label: string; view: ViewId };
}

function loadProgress(): { step: number; completed: number[] } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { step: 0, completed: [] };
    const parsed = JSON.parse(raw) as { step?: number; completed?: number[] };
    return {
      step: typeof parsed.step === "number" ? parsed.step : 0,
      completed: Array.isArray(parsed.completed) ? parsed.completed : [],
    };
  } catch {
    return { step: 0, completed: [] };
  }
}

function saveProgress(step: number, completed: number[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ step, completed }));
}

const STEPS: GuideStep[] = [
  {
    id: "run",
    title: "Run the app",
    icon: MonitorSmartphone,
    content: (
      <>
        <p>
          Chronosity is a desktop app (Tauri), not a website. From the project
          folder:
        </p>
        <ul>
          <li>
            <code>npm install</code> once, then <code>npm run app</code> for
            development.
          </li>
          <li>
            Download an installer from the Chronosity website, or use{" "}
            <code>npm run app:build</code> to create one locally.
          </li>
        </ul>
        <p>
          <code>npm run dev</code> only opens the UI in a browser — sync, folder
          picking, and device discovery will not work there. Always use{" "}
          <code>npm run app</code> or the installed app for the real experience.
        </p>
      </>
    ),
  },
  {
    id: "folders",
    title: "Add sync folders",
    icon: FolderPlus,
    content: (
      <>
        <p>
          A sync folder is a directory Chronosity watches and keeps identical
          across paired devices.
        </p>
        <ul>
          <li>
            Click <strong>+</strong> under <strong>Sync Folders</strong> in the
            sidebar, or open <strong>Settings</strong> → <strong>Add</strong>.
          </li>
          <li>
            Pick a folder on disk. Repeat on every device that should
            participate — use the same logical folder (e.g.{" "}
            <code>Documents/Projects</code>) on each machine.
          </li>
          <li>
            Folder labels become the shared <strong>folder key</strong> peers
            match on. Use the same label on all devices for the same content.
          </li>
        </ul>
      </>
    ),
    action: { label: "Go to Settings", view: "settings" },
  },
  {
    id: "pair",
    title: "Pair devices on your LAN",
    icon: Link2,
    content: (
      <>
        <p>
          Devices discover each other automatically over the local network
          (mDNS). Pairing trusts a peer&apos;s cryptographic identity so sync is
          encrypted and pinned.
        </p>
        <ul>
          <li>
            Put all machines on the <strong>same Wi‑Fi / subnet</strong>. Guest
            networks and VPNs often block discovery.
          </li>
          <li>
            Open <strong>Devices</strong>. Your fingerprint is shown at the top
            — share the short code if you need to verify identity out-of-band.
          </li>
          <li>
            Under <strong>Discovered</strong>, click <strong>Pair</strong> on
            each device you trust. Both sides must pair for a full mesh.
          </li>
          <li>
            Status turns <strong>Connected</strong> when a secure session is
            active. Sync runs in the background every few seconds.
          </li>
        </ul>
      </>
    ),
    action: { label: "Go to Devices", view: "devices" },
  },
  {
    id: "browse",
    title: "Browse files and sync status",
    icon: FolderTree,
    content: (
      <>
        <p>
          The <strong>Browse</strong> tab is your file manager. Select a sync
          folder in the sidebar, then navigate subdirectories like any desktop
          explorer.
        </p>
        <ul>
          <li>
            <strong>Synced</strong> — matches peers; up to date.
          </li>
          <li>
            <strong>Pending</strong> — changed locally; waiting to push or pull.
          </li>
          <li>
            <strong>Local only</strong> — indexed but not yet shared (often
            right after adding a folder).
          </li>
          <li>
            <strong>Conflict</strong> — two devices edited the same file
            offline; newest wins, older copy saved as{" "}
            <code>filename.conflict</code>.
          </li>
        </ul>
        <p>
          Edit files normally in any app. Chronosity detects changes within a
          second or two and syncs without prompts.
        </p>
      </>
    ),
    action: { label: "Go to Browse", view: "browse" },
  },
  {
    id: "activity",
    title: "Activity and conflicts",
    icon: Activity,
    content: (
      <>
        <p>
          The <strong>Activity</strong> feed logs transfers, connection events,
          and conflict resolutions. Chronosity never blocks you with modal
          conflict dialogs — check here if something looked wrong.
        </p>
        <ul>
          <li>
            Conflicts keep the newest file by modified time; the loser is
            preserved as a <code>.conflict</code> sidecar in the same folder.
          </li>
          <li>
            Deletes propagate as tombstones so deleted files are not resurrected
            by stale copies.
          </li>
        </ul>
      </>
    ),
    action: { label: "Go to Activity", view: "activity" },
  },
  {
    id: "settings",
    title: "Settings and sharing",
    icon: Settings,
    content: (
      <>
        <ul>
          <li>
            <strong>Excluded patterns</strong> — globs like <code>*.tmp</code> or{" "}
            <code>node_modules</code> that are never indexed or synced. One
            pattern per line.
          </li>
          <li>
            <strong>Bandwidth limit</strong> — optional upload cap in KB/s (0 =
            unlimited). Advisory in v0.1.
          </li>
          <li>
            <strong>Share set</strong> — under each sync folder, toggle which
            paired devices receive that folder. With no toggles selected, all
            paired devices get the folder.
          </li>
        </ul>
      </>
    ),
    action: { label: "Go to Settings", view: "settings" },
  },
  {
    id: "troubleshoot",
    title: "Troubleshooting",
    icon: Wifi,
    content: (
      <>
        <ul>
          <li>
            <strong>No devices discovered?</strong> Confirm same subnet, no AP
            isolation on the router, and that Windows Firewall allows the app on
            private networks.
          </li>
          <li>
            <strong>Paired but not connected?</strong> The device with the
            smaller ID initiates the connection. Wait a few seconds or restart
            the app on both sides.
          </li>
          <li>
            <strong>Files not syncing?</strong> Check folder labels match,
            devices are paired on both ends, and the path is not excluded in
            Settings.
          </li>
          <li>
            <strong>Large folders?</strong> Initial scan can take a minute.
            Watch Activity for transfer progress.
          </li>
        </ul>
        <div className="mt-4 flex items-start gap-2 rounded-lg border border-border/60 bg-background/40 px-3 py-2.5 text-xs">
          <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-[hsl(var(--success))]" />
          <span>
            Sync is LAN-only and end-to-end encrypted with mutual TLS. No cloud
            servers see your files. Pairing is required — unknown devices are
            rejected.
          </span>
        </div>
        <p className="mt-4">
          <strong>Quick test:</strong> run Chronosity on two computers, add a
          folder on each, pair in Devices, drop a file on one machine, and
          confirm it appears on the other within seconds.
        </p>
      </>
    ),
  },
];

export function ConnectionGuideView() {
  const setView = useAppStore((s) => s.setView);
  const [currentStep, setCurrentStep] = useState(0);
  const [completed, setCompleted] = useState<number[]>([]);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    const saved = loadProgress();
    setCurrentStep(saved.step);
    setCompleted(saved.completed);
    setFinished(saved.completed.length >= STEPS.length);
  }, []);

  const step = STEPS[currentStep];
  const StepIcon = step?.icon ?? BookOpen;
  const isLast = currentStep === STEPS.length - 1;
  const isDone = completed.includes(currentStep);

  function persist(nextStep: number, nextCompleted: number[]) {
    setCurrentStep(nextStep);
    setCompleted(nextCompleted);
    setFinished(nextCompleted.length >= STEPS.length);
    saveProgress(nextStep, nextCompleted);
  }

  function markCompleteAndContinue() {
    const nextCompleted = completed.includes(currentStep)
      ? completed
      : [...completed, currentStep].sort((a, b) => a - b);

    if (isLast) {
      persist(currentStep, nextCompleted);
      setFinished(true);
      return;
    }

    const nextStep = currentStep + 1;
    persist(nextStep, nextCompleted);
  }

  function goBack() {
    if (currentStep > 0) persist(currentStep - 1, completed);
  }

  function jumpTo(index: number) {
    if (index <= currentStep || completed.includes(index)) {
      persist(index, completed);
      setFinished(false);
    }
  }

  function restartGuide() {
    persist(0, []);
    setFinished(false);
  }

  if (finished && completed.length >= STEPS.length) {
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-col items-center px-6 py-16 text-center">
        <div className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-[hsl(var(--success))]/15 text-[hsl(var(--success))]">
          <PartyPopper className="size-7" />
        </div>
        <h1 className="text-lg font-semibold">You&apos;re all set</h1>
        <p className="mt-2 max-w-md text-sm text-muted-foreground">
          You&apos;ve walked through every step. Add a folder, pair your devices,
          and Chronosity will keep them in sync over your local network.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button onClick={() => setView("devices")}>
            Open Devices <ArrowRight className="size-3.5" />
          </Button>
          <Button variant="secondary" onClick={restartGuide}>
            Restart guide
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex h-full w-full max-w-2xl flex-col px-6 py-6">
      <div className="mb-6 shrink-0">
        <div className="mb-1 flex items-center gap-2">
          <BookOpen className="size-5 text-primary" />
          <h1 className="text-lg font-semibold">Connection Guide</h1>
        </div>
        <p className="text-sm text-muted-foreground">
          One step at a time — mark each complete when you&apos;re ready to move
          on.
        </p>
      </div>

      {/* Progress */}
      <div className="mb-6 shrink-0">
        <div className="mb-2 flex items-center justify-between text-xs text-muted-foreground">
          <span>
            Step {currentStep + 1} of {STEPS.length}
          </span>
          <span>{completed.length} completed</span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-all duration-300"
            style={{
              width: `${Math.min(100, ((completed.length + (completed.includes(currentStep) ? 0 : 0.15)) / STEPS.length) * 100)}%`,
            }}
          />
        </div>
        <ol className="mt-4 flex flex-wrap gap-1.5">
          {STEPS.map((s, i) => {
            const done = completed.includes(i);
            const current = i === currentStep;
            const reachable = i <= currentStep || done;
            return (
              <li key={s.id}>
                <button
                  type="button"
                  disabled={!reachable}
                  onClick={() => jumpTo(i)}
                  title={s.title}
                  className={cn(
                    "flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] transition-colors",
                    current &&
                      "border-primary bg-primary/15 text-primary",
                    done &&
                      !current &&
                      "border-[hsl(var(--success))]/40 bg-[hsl(var(--success))]/10 text-[hsl(var(--success))]",
                    !current &&
                      !done &&
                      reachable &&
                      "border-border text-muted-foreground hover:bg-muted/40",
                    !reachable &&
                      "cursor-not-allowed border-border/50 text-muted-foreground/40"
                  )}
                >
                  {done ? (
                    <Check className="size-3" />
                  ) : current ? (
                    <Circle className="size-3 fill-current" />
                  ) : (
                    <span className="size-3 text-center leading-3">{i + 1}</span>
                  )}
                  <span className="hidden sm:inline">{s.title}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      {/* Current step */}
      <article className="min-h-0 flex-1 overflow-y-auto rounded-xl border border-border bg-card/40 p-5">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-sm font-semibold text-primary">
            {currentStep + 1}
          </div>
          <div className="flex items-center gap-2">
            <StepIcon className="size-5 text-primary" />
            <h2 className="text-base font-medium">{step.title}</h2>
          </div>
        </div>

        <div className="space-y-2 text-sm text-muted-foreground [&_strong]:font-medium [&_strong]:text-foreground [&_code]:rounded [&_code]:bg-muted/60 [&_code]:px-1 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-xs [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-4">
          {step.content}
        </div>

        {step.action && (
          <Button
            size="sm"
            variant="secondary"
            className="mt-4"
            onClick={() => setView(step.action!.view)}
          >
            {step.action.label} <ArrowRight className="size-3.5" />
          </Button>
        )}
      </article>

      {/* Navigation */}
      <div className="mt-5 flex shrink-0 items-center justify-between gap-3 border-t border-border pt-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={goBack}
          disabled={currentStep === 0}
          className={cn(currentStep === 0 && "invisible")}
        >
          <ArrowLeft className="size-3.5" /> Back
        </Button>

        <Button size="sm" onClick={markCompleteAndContinue}>
          {isLast ? (
            <>Finish guide</>
          ) : isDone ? (
            <>
              Continue <ArrowRight className="size-3.5" />
            </>
          ) : (
            <>
              <Check className="size-3.5" /> Mark complete & continue
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
