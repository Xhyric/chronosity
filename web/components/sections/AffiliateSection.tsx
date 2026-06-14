import { SectionHeader } from "./Features";
import { DollarSign, Link2, ArrowRight } from "lucide-react";

export function AffiliateSection() {
  return (
    <section
      style={{
        padding: "80px 24px",
        background: "var(--color-bg-card)",
        borderTop: "1px solid var(--color-border)",
        borderBottom: "1px solid var(--color-border)",
      }}
    >
      <div style={{ maxWidth: 900, margin: "0 auto" }}>
        <SectionHeader
          eyebrow="Affiliate Program"
          title="Share it. Earn 50%."
          subtitle="Every customer gets a personal referral link. When someone buys through your link, you earn exactly half — no catch."
        />

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))",
            gap: 20,
            marginTop: 48,
          }}
        >
          {[
            {
              icon: Link2,
              title: "Instant referral link",
              description:
                "After your purchase, visit your account page to get your unique link. Share it anywhere.",
            },
            {
              icon: DollarSign,
              title: "50/50, every time",
              description:
                "No tiers, no thresholds, no MLM nonsense. Every referred sale splits 50/50 to your Stripe account.",
            },
            {
              icon: ArrowRight,
              title: "One flat level",
              description:
                "Your referrals earn you 50%. Their referrals earn them 50%. No pyramid, no pooling, no limits.",
            },
          ].map(({ icon: Icon, title, description }) => (
            <div
              key={title}
              style={{
                background: "var(--color-bg)",
                border: "1px solid var(--color-border)",
                borderRadius: "var(--radius-card)",
                padding: "24px",
              }}
            >
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 8,
                  background: "rgba(40,201,240,0.1)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  marginBottom: 14,
                }}
              >
                <Icon size={18} color="var(--color-primary)" />
              </div>
              <h3 style={{ fontSize: 15, fontWeight: 600, color: "var(--color-text)", marginBottom: 8 }}>
                {title}
              </h3>
              <p style={{ fontSize: 13, color: "var(--color-text-muted)", lineHeight: 1.65 }}>
                {description}
              </p>
            </div>
          ))}
        </div>

        <div style={{ textAlign: "center", marginTop: 40, display: "flex", flexDirection: "column", gap: 12, alignItems: "center" }}>
          <a
            href="/account"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              color: "var(--color-primary)",
              fontSize: 14,
              textDecoration: "none",
              fontWeight: 600,
            }}
          >
            Get your referral link after purchase <ArrowRight size={14} />
          </a>
          <a
            href="/affiliate"
            style={{
              color: "var(--color-text-muted)",
              fontSize: 13,
              textDecoration: "none",
            }}
          >
            Learn more about the affiliate program →
          </a>
        </div>
      </div>
    </section>
  );
}
