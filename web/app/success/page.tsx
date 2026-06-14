import type { Metadata } from "next";
import { CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Thank you — Chronosity" };

export default function SuccessPage() {
  return (
    <div
      style={{
        minHeight: "60vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "64px 24px",
      }}
    >
      <div
        style={{
          maxWidth: 480,
          textAlign: "center",
          background: "var(--color-bg-card)",
          border: "1px solid var(--color-border)",
          borderRadius: 16,
          padding: "48px 40px",
        }}
      >
        <div
          style={{
            width: 64,
            height: 64,
            borderRadius: "50%",
            background: "rgba(72, 187, 120, 0.12)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            margin: "0 auto 24px",
          }}
        >
          <CheckCircle size={32} color="var(--color-success)" />
        </div>
        <h1
          style={{
            fontSize: 28,
            fontWeight: 700,
            color: "var(--color-text)",
            marginBottom: 12,
          }}
        >
          Purchase confirmed!
        </h1>
        <p style={{ color: "var(--color-text-muted)", fontSize: 15, lineHeight: 1.7, marginBottom: 32 }}>
          Check your email for your license key and download link. The email arrives within a
          minute. If you don&apos;t see it, check your spam folder.
        </p>
        <p style={{ color: "var(--color-text-muted)", fontSize: 13, marginBottom: 28 }}>
          Already have your key? Visit your account to find your affiliate referral link.
        </p>
        <Button as="a" href="/account" variant="outline">
          Go to my account
        </Button>
      </div>
    </div>
  );
}
