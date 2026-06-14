"use client";

import { Check, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SectionHeader } from "./Features";
import { ReferralBanner } from "@/components/ReferralBanner";
import { getStoredReferral } from "@/lib/referral";

const INCLUDES = [
  "Windows installer (macOS & Linux coming soon)",
  "All future updates included",
  "Sync unlimited folders",
  "Pair unlimited personal devices",
  "No subscription, no renewal",
  "50% affiliate program access",
];

interface PricingProps {
  priceCents?: number;
  soldCount?: number;
  earlyBirdLimit?: number;
}

export function PricingSection({
  priceCents = 1000,
  soldCount = 0,
  earlyBirdLimit = 10000,
}: PricingProps) {
  const spots = Math.max(0, earlyBirdLimit - soldCount);
  const isEarlyBird = soldCount < earlyBirdLimit;

  return (
    <section id="pricing" style={{ padding: "80px 24px" }}>
      <div style={{ maxWidth: 1120, margin: "0 auto" }}>
        <SectionHeader
          eyebrow="Pricing"
          title="One price. Yours forever."
          subtitle="No subscription. No per-device fees. Pay once, use on all your personal machines."
        />

        <div
          style={{
            maxWidth: 480,
            margin: "48px auto 0",
            background: "var(--color-bg-card)",
            border: "1px solid var(--color-primary)",
            borderRadius: "var(--radius-card)",
            overflow: "hidden",
            boxShadow: "0 0 0 1px rgba(40,201,240,0.1), 0 24px 48px rgba(0,0,0,0.35)",
          }}
        >
          {/* Card header */}
          <div
            style={{
              background: "rgba(40,201,240,0.07)",
              borderBottom: "1px solid var(--color-border)",
              padding: "28px 32px",
            }}
          >
            <p
              style={{
                fontSize: 13,
                fontWeight: 600,
                color: "var(--color-primary)",
                textTransform: "uppercase",
                letterSpacing: "0.08em",
                marginBottom: 4,
              }}
            >
              Lifetime License
            </p>
            <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
              <span
                style={{
                  fontSize: 56,
                  fontWeight: 800,
                  color: "var(--color-text)",
                  letterSpacing: "-0.03em",
                  lineHeight: 1,
                }}
              >
                ${priceCents / 100}
              </span>
              <span style={{ color: "var(--color-text-muted)", fontSize: 15 }}>
                one-time
              </span>
            </div>
            {isEarlyBird && (
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  marginTop: 12,
                  background: "rgba(40,201,240,0.12)",
                  border: "1px solid rgba(40,201,240,0.25)",
                  borderRadius: 100,
                  padding: "4px 12px",
                  fontSize: 12,
                  color: "var(--color-primary)",
                }}
              >
                <Zap size={12} />
                Early-bird — {spots.toLocaleString()} of {earlyBirdLimit.toLocaleString()} spots left
              </div>
            )}
          </div>

          {/* Includes */}
          <div style={{ padding: "28px 32px" }}>
            <p
              style={{
                fontSize: 12,
                fontWeight: 600,
                color: "var(--color-text-muted)",
                textTransform: "uppercase",
                letterSpacing: "0.07em",
                marginBottom: 16,
              }}
            >
              Everything included
            </p>
            <ul style={{ listStyle: "none", padding: 0, display: "flex", flexDirection: "column", gap: 12 }}>
              {INCLUDES.map((item) => (
                <li key={item} style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
                  <Check
                    size={16}
                    color="var(--color-success)"
                    style={{ flexShrink: 0, marginTop: 2 }}
                  />
                  <span style={{ fontSize: 14, color: "var(--color-text)" }}>{item}</span>
                </li>
              ))}
            </ul>

            <div style={{ marginTop: 28 }}>
              <ReferralBanner />
              <BuyButton priceCents={priceCents} />
            </div>

            <p
              style={{
                textAlign: "center",
                fontSize: 12,
                color: "var(--color-text-muted)",
                marginTop: 14,
              }}
            >
              Secured by Stripe. Instant download after payment.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function BuyButton({ priceCents }: { priceCents: number }) {
  async function handleClick() {
    const ref = getStoredReferral();
    const res = await fetch("/api/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(ref ? { ref } : {}),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      alert(
        typeof data.error === "string"
          ? data.error
          : "Something went wrong. Please try again."
      );
      return;
    }
    if (typeof data.url !== "string" || !data.url) {
      alert("Checkout did not return a payment URL. Please try again.");
      return;
    }
    window.location.href = data.url;
  }
  return (
    <Button
      size="lg"
      style={{ width: "100%" }}
      onClick={handleClick}
    >
      Buy Lifetime Access — ${priceCents / 100}
    </Button>
  );
}
