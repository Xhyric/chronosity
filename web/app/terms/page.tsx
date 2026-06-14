import type { Metadata } from "next";

export const metadata: Metadata = { title: "Terms of Service — Chronosity" };

export default function TermsPage() {
  const updated = "June 2026";
  return (
    <article style={{ maxWidth: 720, margin: "0 auto", padding: "64px 24px 80px" }}>
      <h1 style={{ fontSize: 36, fontWeight: 700, color: "var(--color-text)", marginBottom: 8 }}>
        Terms of Service
      </h1>
      <p style={{ color: "var(--color-text-muted)", marginBottom: 40 }}>Last updated: {updated}</p>

      <Prose>
        <h2>1. Acceptance</h2>
        <p>
          By purchasing or downloading Chronosity, you agree to these terms. If you do not agree,
          do not use the software.
        </p>

        <h2>2. License grant</h2>
        <p>
          Upon purchase you receive a personal, non-exclusive, non-transferable license to install
          and use Chronosity on your own devices. You may not resell, sublicense, or redistribute
          the software.
        </p>

        <h2>3. Lifetime license</h2>
        <p>
          &ldquo;Lifetime&rdquo; refers to the commercial lifetime of Chronosity v1. We will honor
          the license as long as the product is actively maintained. You will receive all v1 updates
          at no additional cost.
        </p>

        <h2>4. Refunds</h2>
        <p>
          Contact us within 30 days of purchase at{" "}
          <a href="mailto:hello@chronosity.com">hello@chronosity.com</a> for a full refund if
          Chronosity does not work for your use case.
        </p>

        <h2>5. Affiliate program</h2>
        <p>
          The affiliate program is provided on a best-effort basis. Commissions are paid via Stripe
          Connect and subject to Stripe&apos;s terms. We reserve the right to suspend the program
          with 30 days notice.
        </p>

        <h2>6. Disclaimer</h2>
        <p>
          Chronosity is provided &ldquo;as is&rdquo; without warranty of any kind. We are not
          responsible for data loss. Always maintain independent backups of important files.
        </p>

        <h2>7. Contact</h2>
        <p>
          <a href="mailto:hello@chronosity.com">hello@chronosity.com</a>
        </p>
      </Prose>
    </article>
  );
}

function Prose({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        color: "var(--color-text-muted)",
        lineHeight: 1.75,
        fontSize: 15,
      }}
    >
      <style>{`
        article h2 { font-size: 18px; font-weight: 600; color: var(--color-text); margin: 32px 0 12px; }
        article p { margin: 0 0 14px; }
        article a { color: var(--color-primary); }
      `}</style>
      {children}
    </div>
  );
}
