import { PricingSection } from "@/components/sections/PricingSection";
import { getPricingData } from "@/lib/pricing";
import { getPricingFaqs } from "@/lib/faqs";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Pricing — Chronosity",
  description:
    "One-time $10 lifetime license. No subscription. Sync unlimited folders across all your personal devices.",
};

export const revalidate = 30;

export default async function PricingPage() {
  const pricing = await getPricingData();
  const faqs = getPricingFaqs();

  return (
    <div>
      <PricingSection
        priceCents={pricing.priceCents}
        soldCount={pricing.soldCount}
        earlyBirdLimit={pricing.earlyBirdLimit}
      />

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
            {faqs.map(({ q, a }) => (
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
          <p style={{ textAlign: "center", marginTop: 28 }}>
            <a
              href="/faq"
              style={{
                color: "var(--color-primary)",
                fontSize: 14,
                fontWeight: 600,
                textDecoration: "none",
              }}
            >
              See all FAQ →
            </a>
          </p>
        </div>
      </section>
    </div>
  );
}
