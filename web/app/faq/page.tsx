import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "FAQ — Chronosity",
  description: "Frequently asked questions about Chronosity LAN file sync.",
};

const FAQS = [
  {
    q: "What is Chronosity?",
    a: "Chronosity is a desktop application that syncs folders between your computers directly over your local Wi-Fi network. No cloud service is involved in the sync path — files travel directly from machine to machine.",
  },
  {
    q: "Is this like Dropbox or Google Drive?",
    a: "No. Dropbox and Google Drive route your files through their servers. Chronosity is LAN-only: files travel directly between your devices. There is no Chronosity server in the middle.",
  },
  {
    q: "What platforms are supported?",
    a: "Windows is available now. macOS and Linux are next on the roadmap.",
  },
  {
    q: "Does it work over the internet?",
    a: "V1 is LAN-only — devices must be on the same local network. Internet relay (for VPN-less remote sync) is planned for a future release.",
  },
  {
    q: "How does the conflict resolution work?",
    a: "If you edit the same file on two offline devices, Chronosity uses the modification time to decide which version wins when they reconnect. The losing version is kept as a .conflict sidecar file. No manual prompt ever blocks your work.",
  },
  {
    q: "Is my data encrypted?",
    a: "Yes. Every device-to-device connection uses mutual TLS with Ed25519 certificate pinning. You pair devices explicitly, and unknown devices are rejected. Your files are never readable in transit.",
  },
  {
    q: "What is the pricing model?",
    a: "Chronosity costs $10 as a one-time lifetime purchase. No subscription, no renewal, no per-device fee. The first 10,000 copies are sold at this early-bird price.",
  },
  {
    q: "Can I get a refund?",
    a: "If Chronosity doesn't work for you, contact us within 30 days for a full refund.",
  },
  {
    q: "How does the affiliate program work?",
    a: "After your purchase, you receive a personal referral link. When someone buys through your link, you earn 50% of the sale — transferred directly to your Stripe account. One flat level, no MLM.",
  },
  {
    q: "What if I reinstall my computer?",
    a: "Log into your account at chronosity.com/account using your license key to download the installer again and re-enter your key.",
  },
];

export default function FAQPage() {
  return (
    <section style={{ padding: "64px 24px 80px", maxWidth: 760, margin: "0 auto" }}>
      <div style={{ textAlign: "center", marginBottom: 48 }}>
        <h1
          style={{
            fontSize: "clamp(28px, 5vw, 44px)",
            fontWeight: 700,
            color: "var(--color-text)",
            letterSpacing: "-0.02em",
            marginBottom: 12,
          }}
        >
          Frequently asked questions
        </h1>
        <p style={{ fontSize: 16, color: "var(--color-text-muted)" }}>
          Anything else?{" "}
          <a href="mailto:hello@chronosity.com" style={{ color: "var(--color-primary)" }}>
            hello@chronosity.com
          </a>
        </p>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {FAQS.map(({ q, a }) => (
          <details
            key={q}
            style={{
              background: "var(--color-bg-card)",
              border: "1px solid var(--color-border)",
              borderRadius: 10,
              padding: "0",
              cursor: "pointer",
            }}
          >
            <summary
              style={{
                padding: "18px 24px",
                fontSize: 15,
                fontWeight: 600,
                color: "var(--color-text)",
                listStyle: "none",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              {q}
              <span style={{ color: "var(--color-primary)", fontSize: 20, flexShrink: 0 }}>+</span>
            </summary>
            <p
              style={{
                padding: "0 24px 18px",
                fontSize: 14,
                color: "var(--color-text-muted)",
                lineHeight: 1.7,
                margin: 0,
              }}
            >
              {a}
            </p>
          </details>
        ))}
      </div>
    </section>
  );
}
