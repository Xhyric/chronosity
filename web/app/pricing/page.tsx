import { PricingSection } from "@/components/sections/PricingSection";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Pricing — Chronosity",
  description:
    "One-time $10 lifetime license. No subscription. Sync unlimited folders across all your personal devices.",
};

async function getPricingData() {
  try {
    const { getSql } = await import("@/lib/db");
    const sql = getSql();
    const rows =
      await sql`SELECT price_cents, sold_count, early_bird_limit FROM pricing_tier WHERE id = 1`;
    return rows[0] ?? null;
  } catch {
    return null;
  }
}

export const revalidate = 30;

export default async function PricingPage() {
  const pricing = await getPricingData();

  return (
    <div>
      <PricingSection
        priceCents={pricing?.price_cents ?? 1000}
        soldCount={pricing?.sold_count ?? 0}
        earlyBirdLimit={pricing?.early_bird_limit ?? 10000}
      />

      {/* FAQ mini */}
      <section style={{ padding: "0 24px 80px" }}>
        <div style={{ maxWidth: 640, margin: "0 auto" }}>
          <h2
            style={{
              fontSize: 22,
              fontWeight: 700,
              color: "var(--color-text)",
              marginBottom: 28,
              textAlign: "center",
            }}
          >
            Common questions
          </h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            {FAQS.map(({ q, a }) => (
              <div
                key={q}
                style={{
                  background: "var(--color-bg-card)",
                  border: "1px solid var(--color-border)",
                  borderRadius: 10,
                  padding: "20px 24px",
                }}
              >
                <p style={{ fontWeight: 600, color: "var(--color-text)", marginBottom: 8 }}>{q}</p>
                <p style={{ color: "var(--color-text-muted)", fontSize: 14, lineHeight: 1.65 }}>{a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

const FAQS = [
  {
    q: "Is it really one-time? No subscription?",
    a: "Yes. You pay $10 once and own it forever. No renewal, no annual fee, no feature paywalls.",
  },
  {
    q: "What happens to my files if I stop using Chronosity?",
    a: "Nothing. Your files stay exactly where they are. We don't move them to cloud storage — they live on your own disk.",
  },
  {
    q: "What platforms are supported?",
    a: "Windows is available now. macOS and Linux installers are coming in the next release.",
  },
  {
    q: "How many devices can I use it on?",
    a: "All your personal devices. There's no artificial device cap.",
  },
  {
    q: "What if the price goes up? Am I locked in at $10?",
    a: "Yes — early-bird buyers pay $10 and keep their license forever at that price. After 10,000 copies, the price increases for new buyers only.",
  },
];
