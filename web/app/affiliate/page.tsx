"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { SectionHeader } from "@/components/sections/Features";
import { getAffiliateFaqs } from "@/lib/faqs";
import { Link2, DollarSign, Share2, ArrowRight } from "lucide-react";

const AFFILIATE_FAQS = getAffiliateFaqs();

export default function AffiliatePage() {
  const [salesCount, setSalesCount] = useState(10);
  const [priceCents, setPriceCents] = useState(1000);

  const earnings = (salesCount * priceCents * 0.5) / 100;

  return (
    <>
      <section style={{ padding: "80px 24px 48px", textAlign: "center" }}>
        <div style={{ maxWidth: 720, margin: "0 auto" }}>
          <SectionHeader
            eyebrow="Affiliate Program"
            title="Share Chronosity. Earn 50%."
            subtitle="Every customer gets a personal referral link. When someone buys through your link, you earn exactly half — no tiers, no catch."
          />
          <div style={{ marginTop: 32 }}>
            <Button as="a" href="/pricing" size="lg">
              Buy & get your link
            </Button>
          </div>
        </div>
      </section>

      <section
        style={{
          padding: "48px 24px",
          background: "var(--color-bg-card)",
          borderTop: "1px solid var(--color-border)",
          borderBottom: "1px solid var(--color-border)",
        }}
      >
        <div style={{ maxWidth: 900, margin: "0 auto" }}>
          <h2
            style={{
              fontSize: 22,
              fontWeight: 700,
              color: "var(--color-text)",
              textAlign: "center",
              marginBottom: 40,
            }}
          >
            How it works
          </h2>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
              gap: 24,
            }}
          >
            {[
              {
                step: "1",
                icon: DollarSign,
                title: "Buy Chronosity",
                description: "Purchase a lifetime license. Every buyer automatically gets affiliate access.",
              },
              {
                step: "2",
                icon: Link2,
                title: "Get your link",
                description: "Visit your account page to copy your unique referral link.",
              },
              {
                step: "3",
                icon: Share2,
                title: "Share & earn",
                description: "Post it anywhere. You earn 50% of every sale through your link.",
              },
            ].map(({ step, icon: Icon, title, description }) => (
              <div
                key={step}
                style={{
                  background: "var(--color-bg)",
                  border: "1px solid var(--color-border)",
                  borderRadius: 12,
                  padding: "24px",
                  textAlign: "center",
                }}
              >
                <div
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: "50%",
                    background: "rgba(40,201,240,0.12)",
                    color: "var(--color-primary)",
                    fontWeight: 700,
                    fontSize: 14,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    margin: "0 auto 14px",
                  }}
                >
                  {step}
                </div>
                <Icon size={20} color="var(--color-primary)" style={{ marginBottom: 12 }} />
                <h3 style={{ fontSize: 15, fontWeight: 600, color: "var(--color-text)", marginBottom: 8 }}>
                  {title}
                </h3>
                <p style={{ fontSize: 13, color: "var(--color-text-muted)", lineHeight: 1.65, margin: 0 }}>
                  {description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section style={{ padding: "80px 24px" }}>
        <div style={{ maxWidth: 480, margin: "0 auto" }}>
          <h2
            style={{
              fontSize: 22,
              fontWeight: 700,
              color: "var(--color-text)",
              textAlign: "center",
              marginBottom: 32,
            }}
          >
            Earnings calculator
          </h2>
          <div
            style={{
              background: "var(--color-bg-card)",
              border: "1px solid var(--color-border)",
              borderRadius: 12,
              padding: "28px 32px",
            }}
          >
            <label style={{ display: "block", marginBottom: 20 }}>
              <span
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  color: "var(--color-text-muted)",
                  textTransform: "uppercase",
                  letterSpacing: "0.07em",
                }}
              >
                Referrals
              </span>
              <input
                type="range"
                min={1}
                max={100}
                value={salesCount}
                onChange={(e) => setSalesCount(Number(e.target.value))}
                style={{ width: "100%", marginTop: 8 }}
              />
              <span style={{ fontSize: 14, color: "var(--color-text)" }}>{salesCount} sales</span>
            </label>
            <label style={{ display: "block", marginBottom: 24 }}>
              <span
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  color: "var(--color-text-muted)",
                  textTransform: "uppercase",
                  letterSpacing: "0.07em",
                }}
              >
                Price per sale
              </span>
              <select
                value={priceCents}
                onChange={(e) => setPriceCents(Number(e.target.value))}
                style={{
                  width: "100%",
                  marginTop: 8,
                  padding: "8px 12px",
                  background: "var(--color-bg)",
                  border: "1px solid var(--color-border)",
                  borderRadius: 6,
                  color: "var(--color-text)",
                  fontSize: 14,
                }}
              >
                <option value={1000}>$10 (current early-bird)</option>
                <option value={1500}>$15 (example future price)</option>
                <option value={2000}>$20 (example future price)</option>
              </select>
            </label>
            <div
              style={{
                textAlign: "center",
                padding: "20px",
                background: "rgba(40,201,240,0.08)",
                borderRadius: 8,
                border: "1px solid rgba(40,201,240,0.2)",
              }}
            >
              <p style={{ fontSize: 13, color: "var(--color-text-muted)", margin: "0 0 4px" }}>
                You would earn
              </p>
              <p
                style={{
                  fontSize: 36,
                  fontWeight: 800,
                  color: "var(--color-primary)",
                  margin: 0,
                }}
              >
                ${earnings.toFixed(2)}
              </p>
              <p style={{ fontSize: 12, color: "var(--color-text-muted)", margin: "8px 0 0" }}>
                50% of ${((salesCount * priceCents) / 100).toFixed(2)} in referred sales
              </p>
            </div>
          </div>
        </div>
      </section>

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
            Affiliate FAQ
          </h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {AFFILIATE_FAQS.map(({ q, a }) => (
              <details
                key={q}
                style={{
                  background: "var(--color-bg-card)",
                  border: "1px solid var(--color-border)",
                  borderRadius: 10,
                  padding: "16px 20px",
                }}
              >
                <summary
                  style={{
                    fontWeight: 600,
                    color: "var(--color-text)",
                    cursor: "pointer",
                    fontSize: 15,
                  }}
                >
                  {q}
                </summary>
                <p
                  style={{
                    color: "var(--color-text-muted)",
                    fontSize: 14,
                    lineHeight: 1.65,
                    marginTop: 12,
                    marginBottom: 0,
                  }}
                >
                  {a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section
        style={{
          padding: "48px 24px 80px",
          textAlign: "center",
          borderTop: "1px solid var(--color-border)",
        }}
      >
        <p style={{ color: "var(--color-text-muted)", fontSize: 15, marginBottom: 20 }}>
          Already purchased? Get your referral link now.
        </p>
        <a
          href="/account"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            color: "var(--color-primary)",
            fontSize: 15,
            fontWeight: 600,
            textDecoration: "none",
          }}
        >
          Go to my account <ArrowRight size={16} />
        </a>
      </section>
    </>
  );
}
