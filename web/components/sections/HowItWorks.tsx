import { SectionHeader } from "./Features";

const STEPS = [
  {
    n: "01",
    title: "Install on each device",
    description:
      "Download the installer for Windows, macOS, or Linux. It installs in seconds and creates a unique encrypted identity for that machine.",
  },
  {
    n: "02",
    title: "Add folders and pair devices",
    description:
      "Pick the folders you want to sync. On the Devices tab, scan the QR code on your other machine to pair them. One time, ever.",
  },
  {
    n: "03",
    title: "Just use your computer normally",
    description:
      "Edit, create, delete — Chronosity watches for changes and syncs them automatically in the background. No button to press.",
  },
];

export function HowItWorks() {
  return (
    <section
      style={{
        padding: "80px 24px",
        background: "var(--color-bg-card)",
        borderTop: "1px solid var(--color-border)",
        borderBottom: "1px solid var(--color-border)",
      }}
    >
      <div style={{ maxWidth: 1120, margin: "0 auto" }}>
        <SectionHeader
          eyebrow="Setup in minutes"
          title="How it works"
          subtitle="No accounts, no cloud credentials, no configuration files. Pair devices once and forget."
        />

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
            gap: 32,
            marginTop: 56,
            position: "relative",
          }}
        >
          {STEPS.map(({ n, title, description }) => (
            <div key={n} style={{ textAlign: "center" }}>
              <div
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: "50%",
                  border: "2px solid var(--color-primary)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  margin: "0 auto 20px",
                  fontSize: 15,
                  fontWeight: 700,
                  color: "var(--color-primary)",
                  background: "rgba(40,201,240,0.06)",
                }}
              >
                {n}
              </div>
              <h3
                style={{
                  fontSize: 18,
                  fontWeight: 600,
                  color: "var(--color-text)",
                  marginBottom: 10,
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
