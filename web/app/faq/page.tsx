import type { Metadata } from "next";
import { getGeneralFaqs } from "@/lib/faqs";

export const metadata: Metadata = {
  title: "FAQ — Chronosity",
  description: "Frequently asked questions about Chronosity LAN file sync.",
};

export default function FAQPage() {
  const faqs = getGeneralFaqs();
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
        {faqs.map(({ q, a }) => (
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
