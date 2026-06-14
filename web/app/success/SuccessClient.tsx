"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { clearStoredReferral } from "@/lib/referral";

interface SessionInfo {
  paid: boolean;
  amountCents: number;
  emailMasked: string | null;
}

export default function SuccessClient() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id");
  const [session, setSession] = useState<SessionInfo | null>(null);
  const [loading, setLoading] = useState(!!sessionId);

  useEffect(() => {
    clearStoredReferral();
  }, []);

  useEffect(() => {
    if (!sessionId) return;
    fetch(`/api/checkout/session?session_id=${encodeURIComponent(sessionId)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setSession(data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [sessionId]);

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
          maxWidth: 520,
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

        {loading && (
          <p style={{ color: "var(--color-text-muted)", fontSize: 14, marginBottom: 24 }}>
            Loading order details…
          </p>
        )}

        {session && (
          <div
            style={{
              background: "var(--color-bg)",
              border: "1px solid var(--color-border)",
              borderRadius: 8,
              padding: "16px 20px",
              marginBottom: 24,
              textAlign: "left",
            }}
          >
            <p style={{ fontSize: 13, color: "var(--color-text-muted)", margin: "0 0 4px" }}>
              Amount paid
            </p>
            <p style={{ fontSize: 20, fontWeight: 700, color: "var(--color-text)", margin: "0 0 12px" }}>
              ${(session.amountCents / 100).toFixed(2)}
            </p>
            {session.emailMasked && (
              <>
                <p style={{ fontSize: 13, color: "var(--color-text-muted)", margin: "0 0 4px" }}>
                  Confirmation sent to
                </p>
                <p style={{ fontSize: 14, color: "var(--color-text)", margin: 0 }}>
                  {session.emailMasked}
                </p>
              </>
            )}
          </div>
        )}

        <div
          style={{
            textAlign: "left",
            marginBottom: 28,
            padding: "0 8px",
          }}
        >
          <p
            style={{
              fontSize: 12,
              fontWeight: 600,
              color: "var(--color-text-muted)",
              textTransform: "uppercase",
              letterSpacing: "0.07em",
              marginBottom: 12,
            }}
          >
            Next steps
          </p>
          <ol
            style={{
              margin: 0,
              paddingLeft: 20,
              color: "var(--color-text-muted)",
              fontSize: 14,
              lineHeight: 1.8,
            }}
          >
            <li>Check your email for your license key and download link</li>
            <li>Download and install Chronosity on your device</li>
            <li>Enter your license key in the app&apos;s License tab</li>
            <li>
              Visit your account page to get your{" "}
              <strong style={{ color: "var(--color-text)" }}>affiliate referral link</strong>
            </li>
          </ol>
        </div>

        <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
          <Button as="a" href="/account">
            Go to my account
          </Button>
          <Button as="a" href="/faq" variant="outline">
            Read FAQ
          </Button>
        </div>
      </div>
    </div>
  );
}
