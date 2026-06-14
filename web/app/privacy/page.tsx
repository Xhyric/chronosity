import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy Policy — Chronosity" };

export default function PrivacyPage() {
  const updated = "June 2026";
  return (
    <article style={{ maxWidth: 720, margin: "0 auto", padding: "64px 24px 80px" }}>
      <h1 style={{ fontSize: 36, fontWeight: 700, color: "var(--color-text)", marginBottom: 8 }}>
        Privacy Policy
      </h1>
      <p style={{ color: "var(--color-text-muted)", marginBottom: 40 }}>Last updated: {updated}</p>

      <style>{`
        article h2 { font-size: 18px; font-weight: 600; color: var(--color-text); margin: 32px 0 12px; }
        article p { margin: 0 0 14px; color: var(--color-text-muted); line-height: 1.75; font-size: 15px; }
        article ul { margin: 0 0 14px; padding-left: 24px; color: var(--color-text-muted); line-height: 1.75; font-size: 15px; }
        article a { color: var(--color-primary); }
      `}</style>

      <h2>What we collect</h2>
      <p>When you make a purchase, we collect:</p>
      <ul>
        <li>Email address (to deliver your license and download link)</li>
        <li>Payment information (processed by Stripe — we never see your card number)</li>
        <li>License activation device fingerprint (if you activate in-app)</li>
      </ul>

      <h2>What we do not collect</h2>
      <p>
        We have no visibility into your files, folder names, file contents, or sync activity. The
        Chronosity desktop app communicates only between devices on your local network. No telemetry
        leaves your machine.
      </p>

      <h2>Third-party services</h2>
      <ul>
        <li>
          <strong>Stripe</strong> — payment processing. Subject to{" "}
          <a href="https://stripe.com/privacy" target="_blank" rel="noopener">
            Stripe&apos;s Privacy Policy
          </a>
          .
        </li>
        <li>
          <strong>Neon</strong> — database hosting for customer and license records.
        </li>
        <li>
          <strong>Resend</strong> — transactional email for license delivery.
        </li>
        <li>
          <strong>Vercel</strong> — website hosting. Subject to{" "}
          <a href="https://vercel.com/legal/privacy-policy" target="_blank" rel="noopener">
            Vercel&apos;s Privacy Policy
          </a>
          .
        </li>
      </ul>

      <h2>Data retention</h2>
      <p>
        Purchase and license records are retained for as long as we operate Chronosity. You may
        request deletion of your account by emailing us.
      </p>

      <h2>Contact</h2>
      <p>
        <a href="mailto:hello@chronosity.com">hello@chronosity.com</a>
      </p>
    </article>
  );
}
