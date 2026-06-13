import { ArrowDown, Download, Shield, Wifi } from "lucide-react";
import { AppPreview } from "./AppPreview";

export function Hero() {
  return (
    <section className="relative mx-auto max-w-6xl px-6 pb-20 pt-12 md:pb-28 md:pt-20">
      <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
        <div>
          <div className="animate-fade-up mb-4 inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-3 py-1 text-xs text-muted-foreground">
            <Wifi className="size-3.5 text-primary" />
            v0.1 — Windows, macOS & Linux
          </div>

          <h1 className="animate-fade-up-delay-1 text-4xl font-semibold tracking-tight md:text-5xl lg:text-[3.25rem] lg:leading-[1.1]">
            Sync files across your devices{" "}
            <span className="text-primary">without the cloud</span>
          </h1>

          <p className="animate-fade-up-delay-2 mt-5 max-w-xl text-base leading-relaxed text-muted-foreground md:text-lg">
            Chronosity keeps your folders in sync over local Wi‑Fi — peer to
            peer, offline-first, and encrypted. No subscription, no upload queue,
            no account required.
          </p>

          <div className="animate-fade-up-delay-3 mt-8 flex flex-wrap items-center gap-4">
            <a
              href="#download"
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
            >
              <Download className="size-4" />
              Download for your device
            </a>
            <a
              href="#how-it-works"
              className="inline-flex items-center gap-2 rounded-lg border border-border px-5 py-3 text-sm text-foreground transition-colors hover:bg-card"
            >
              See how it works
              <ArrowDown className="size-4" />
            </a>
          </div>

          <div className="mt-10 flex flex-wrap gap-6 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Shield className="size-3.5 text-[hsl(var(--success))]" />
              Mutual TLS + pairing
            </span>
            <span>LAN-only sync path</span>
            <span>Non-blocking conflicts</span>
          </div>
        </div>

        <div className="animate-fade-up-delay-2 lg:justify-self-end">
          <AppPreview />
        </div>
      </div>
    </section>
  );
}
