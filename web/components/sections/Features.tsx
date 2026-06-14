"use client";

import { Wifi, ShieldCheck, FolderSync, RefreshCw, GitMerge, LayoutDashboard } from "lucide-react";

const FEATURES = [
  {
    icon: Wifi,
    title: "LAN-only sync",
    description:
      "Files travel directly between your machines. They never leave your network or touch any server.",
  },
  {
    icon: ShieldCheck,
    title: "Mutual TLS encryption",
    description:
      "Every connection is authenticated with Ed25519 certificates. Unknown devices are rejected without exception.",
  },
  {
    icon: FolderSync,
    title: "Multiple sync folders",
    description:
      "Sync Documents, Projects, Photos — anything. Control which devices are part of each folder independently.",
  },
  {
    icon: RefreshCw,
    title: "Always reconnects",
    description:
      "Sleep, wake, Wi-Fi drops — Chronosity picks up exactly where it left off. No manual intervention.",
  },
  {
    icon: GitMerge,
    title: "Non-blocking conflicts",
    description:
      "Simultaneous offline edits auto-resolve: newest file wins, loser is saved as a .conflict copy. No modal prompts ever.",
  },
  {
    icon: LayoutDashboard,
    title: "Clean dashboard",
    description:
      "Browse files, check sync status, manage pairings, and view the activity feed — all in one polished interface.",
  },
];

export function Features() {
  return (
    <section id="features" style={{ padding: "80px 24px" }}>
      <div style={{ maxWidth: 1120, margin: "0 auto" }}>
        <SectionHeader
          eyebrow="Everything you need"
          title="Built for people who want control"
          subtitle="Chronosity covers the full sync lifecycle — discovery, pairing, transfer, conflicts — with no configuration required."
        />

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
            gap: 20,
            marginTop: 48,
          }}
        >
          {FEATURES.map(({ icon: Icon, title, description }) => (
            <div
              key={title}
              style={{
                background: "var(--color-bg-card)",
                border: "1px solid var(--color-border)",
                borderRadius: "var(--radius-card)",
                padding: "28px 24px",
                transition: "border-color 0.2s",
              }}
              onMouseEnter={(e) =>
                (e.currentTarget.style.borderColor = "rgba(40,201,240,0.35)")
              }
              onMouseLeave={(e) =>
                (e.currentTarget.style.borderColor = "var(--color-border)")
              }
            >
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 10,
                  background: "rgba(40,201,240,0.1)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  marginBottom: 16,
                }}
              >
                <Icon size={20} color="var(--color-primary)" />
              </div>
              <h3
                style={{
                  fontSize: 16,
                  fontWeight: 600,
                  color: "var(--color-text)",
                  marginBottom: 8,
                }}
              >
                {title}
              </h3>
              <p style={{ fontSize: 14, color: "var(--color-text-muted)", lineHeight: 1.65 }}>
                {description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function SectionHeader({
  eyebrow,
  title,
  subtitle,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
}) {
  return (
    <div style={{ textAlign: "center", maxWidth: 640, margin: "0 auto" }}>
      {eyebrow && (
        <p
          style={{
            fontSize: 13,
            fontWeight: 600,
            color: "var(--color-primary)",
            textTransform: "uppercase",
            letterSpacing: "0.08em",
            marginBottom: 12,
          }}
        >
          {eyebrow}
        </p>
      )}
      <h2
        style={{
          fontSize: "clamp(28px, 4vw, 40px)",
          fontWeight: 700,
          color: "var(--color-text)",
          letterSpacing: "-0.02em",
          lineHeight: 1.2,
          marginBottom: subtitle ? 16 : 0,
        }}
      >
        {title}
      </h2>
      {subtitle && (
        <p style={{ fontSize: 17, color: "var(--color-text-muted)", lineHeight: 1.65 }}>
          {subtitle}
        </p>
      )}
    </div>
  );
}
