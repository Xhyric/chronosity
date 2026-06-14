"use client";

import { Button } from "@/components/ui/button";
import { Shield, Wifi, Zap } from "lucide-react";

export function Hero() {
  return (
    <section
      style={{
        position: "relative",
        overflow: "hidden",
        padding: "100px 24px 80px",
        textAlign: "center",
      }}
    >
      {/* Glow blob */}
      <div
        aria-hidden
        style={{
          position: "absolute",
          top: "20%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          width: 600,
          height: 400,
          borderRadius: "50%",
          background:
            "radial-gradient(ellipse, rgba(40, 201, 240, 0.12) 0%, transparent 70%)",
          pointerEvents: "none",
        }}
      />

      <div style={{ position: "relative", maxWidth: 760, margin: "0 auto" }}>
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            background: "var(--color-bg-card)",
            border: "1px solid var(--color-border)",
            borderRadius: 100,
            padding: "5px 14px",
            fontSize: 13,
            color: "var(--color-primary)",
            marginBottom: 28,
          }}
        >
          <span
            style={{
              width: 7,
              height: 7,
              borderRadius: "50%",
              backgroundColor: "var(--color-primary)",
              display: "inline-block",
            }}
          />
          v0.1 — Windows available now
        </div>

        <h1
          style={{
            fontSize: "clamp(38px, 6vw, 64px)",
            fontWeight: 800,
            lineHeight: 1.1,
            letterSpacing: "-0.03em",
            color: "var(--color-text)",
            marginBottom: 24,
          }}
        >
          Stop uploading your files
          <br />
          <span style={{ color: "var(--color-primary)" }}>to someone else&apos;s cloud.</span>
        </h1>

        <p
          style={{
            fontSize: "clamp(16px, 2.5vw, 20px)",
            color: "var(--color-text-muted)",
            lineHeight: 1.65,
            maxWidth: 580,
            margin: "0 auto 40px",
          }}
        >
          Chronosity syncs your folders across all your devices over your local Wi-Fi.
          Instant, encrypted, offline-first — and yours forever for a one-time payment.
        </p>

        <div
          style={{
            display: "flex",
            gap: 12,
            justifyContent: "center",
            flexWrap: "wrap",
            marginBottom: 48,
          }}
        >
          <Button as="a" href="/pricing" size="lg">
            Buy Lifetime — $10
          </Button>
          <Button as="a" href="/#features" variant="outline" size="lg">
            See how it works
          </Button>
        </div>

        {/* Trust badges */}
        <div
          style={{
            display: "flex",
            gap: 24,
            justifyContent: "center",
            flexWrap: "wrap",
            color: "var(--color-text-muted)",
            fontSize: 13,
          }}
        >
          {[
            { icon: Shield, text: "Mutual TLS encrypted" },
            { icon: Wifi, text: "LAN-only, no cloud" },
            { icon: Zap, text: "Instant file sync" },
          ].map(({ icon: Icon, text }) => (
            <div key={text} style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <Icon size={14} color="var(--color-primary)" />
              {text}
            </div>
          ))}
        </div>
      </div>

      {/* Mockup */}
      <div
        style={{
          maxWidth: 880,
          margin: "60px auto 0",
          borderRadius: 16,
          border: "1px solid var(--color-border)",
          overflow: "hidden",
          boxShadow: "0 32px 80px rgba(0,0,0,0.5), 0 0 0 1px rgba(40,201,240,0.08)",
        }}
      >
        <AppMockup />
      </div>
    </section>
  );
}

function AppMockup() {
  return (
    <div
      style={{
        background: "var(--color-bg-card)",
        padding: 0,
        aspectRatio: "16/9",
        display: "flex",
        flexDirection: "column",
      }}
    >
      {/* Window chrome */}
      <div
        style={{
          background: "var(--color-bg-muted)",
          borderBottom: "1px solid var(--color-border)",
          padding: "10px 16px",
          display: "flex",
          alignItems: "center",
          gap: 8,
        }}
      >
        <div style={{ display: "flex", gap: 6 }}>
          {["#ff5f57", "#febc2e", "#28c840"].map((c) => (
            <div
              key={c}
              style={{ width: 12, height: 12, borderRadius: "50%", background: c }}
            />
          ))}
        </div>
        <span
          style={{
            flex: 1,
            textAlign: "center",
            fontSize: 12,
            color: "var(--color-text-muted)",
          }}
        >
          Chronosity
        </span>
      </div>

      {/* Mock dashboard */}
      <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>
        {/* Sidebar */}
        <div
          style={{
            width: 160,
            borderRight: "1px solid var(--color-border)",
            background: "var(--color-bg)",
            padding: "16px 12px",
            display: "flex",
            flexDirection: "column",
            gap: 4,
          }}
        >
          {[
            { label: "Browse", active: true },
            { label: "Devices" },
            { label: "Activity" },
            { label: "Guide" },
            { label: "Settings" },
          ].map(({ label, active }) => (
            <div
              key={label}
              style={{
                padding: "7px 12px",
                borderRadius: 6,
                fontSize: 12,
                color: active ? "var(--color-primary)" : "var(--color-text-muted)",
                background: active ? "rgba(40,201,240,0.1)" : "transparent",
                fontWeight: active ? 600 : 400,
              }}
            >
              {label}
            </div>
          ))}
        </div>

        {/* Main content */}
        <div style={{ flex: 1, padding: "20px", overflow: "hidden" }}>
          <div
            style={{
              fontSize: 11,
              color: "var(--color-text-muted)",
              marginBottom: 12,
              textTransform: "uppercase",
              letterSpacing: "0.07em",
            }}
          >
            Synced Folders
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {[
              { name: "Documents", files: "2,847 files", status: "synced" },
              { name: "Projects", files: "5,120 files", status: "syncing" },
              { name: "Photos", files: "9,403 files", status: "synced" },
            ].map((folder) => (
              <div
                key={folder.name}
                style={{
                  background: "var(--color-bg-muted)",
                  border: "1px solid var(--color-border)",
                  borderRadius: 8,
                  padding: "10px 14px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <div>
                  <div style={{ fontSize: 13, color: "var(--color-text)", fontWeight: 500 }}>
                    {folder.name}
                  </div>
                  <div style={{ fontSize: 11, color: "var(--color-text-muted)" }}>
                    {folder.files}
                  </div>
                </div>
                <div
                  style={{
                    fontSize: 11,
                    color:
                      folder.status === "synced"
                        ? "var(--color-success)"
                        : "var(--color-primary)",
                    background:
                      folder.status === "synced"
                        ? "rgba(72, 187, 120, 0.1)"
                        : "rgba(40, 201, 240, 0.1)",
                    padding: "3px 8px",
                    borderRadius: 100,
                    fontWeight: 600,
                  }}
                >
                  {folder.status === "synced" ? "✓ Synced" : "⟳ Syncing"}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
