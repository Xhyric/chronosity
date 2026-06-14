"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Copy, ExternalLink, Check } from "lucide-react";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://chronosity.com";

export default function AccountPage() {
  const [key, setKey] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "found" | "error">("idle");
  const [data, setData] = useState<AccountData | null>(null);

  async function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    setStatus("loading");
    const res = await fetch(`/api/account?key=${encodeURIComponent(key.trim())}`);
    if (!res.ok) {
      setStatus("error");
      return;
    }
    const json = await res.json();
    setData(json);
    setStatus("found");
  }

  return (
    <div style={{ maxWidth: 600, margin: "0 auto", padding: "64px 24px 80px" }}>
      <h1
        style={{
          fontSize: 32,
          fontWeight: 700,
          color: "var(--color-text)",
          marginBottom: 8,
          letterSpacing: "-0.02em",
        }}
      >
        My account
      </h1>
      <p style={{ color: "var(--color-text-muted)", marginBottom: 40, fontSize: 15 }}>
        Enter your license key to access your download link and affiliate program.
      </p>

      {status !== "found" && (
        <form
          onSubmit={handleLookup}
          style={{
            background: "var(--color-bg-card)",
            border: "1px solid var(--color-border)",
            borderRadius: 12,
            padding: "28px 32px",
          }}
        >
          <label
            htmlFor="key"
            style={{
              display: "block",
              fontSize: 12,
              fontWeight: 600,
              color: "var(--color-text-muted)",
              textTransform: "uppercase",
              letterSpacing: "0.07em",
              marginBottom: 8,
            }}
          >
            License key
          </label>
          <input
            id="key"
            type="text"
            value={key}
            onChange={(e) => setKey(e.target.value)}
            placeholder="CHRON-XXXXXX-XXXXXX-XXXXXX"
            required
            style={{
              width: "100%",
              background: "var(--color-bg)",
              border: "1px solid var(--color-border)",
              borderRadius: 6,
              padding: "10px 14px",
              color: "var(--color-text)",
              fontSize: 15,
              fontFamily: "monospace",
              marginBottom: 20,
              outline: "none",
              boxSizing: "border-box",
            }}
          />
          {status === "error" && (
            <p
              style={{
                color: "#fc8181",
                fontSize: 13,
                marginBottom: 14,
              }}
            >
              Key not found. Check your purchase confirmation email.
            </p>
          )}
          <Button type="submit" disabled={status === "loading"}>
            {status === "loading" ? "Looking up…" : "Access my account"}
          </Button>
        </form>
      )}

      {status === "found" && data && <AccountDashboard data={data} />}
    </div>
  );
}

interface AccountData {
  email: string;
  licenseKey: string;
  downloadToken: string;
  referralCode: string;
  totalEarnedCents: number;
  connectStatus: string;
  connectUrl?: string;
}

function AccountDashboard({ data }: { data: AccountData }) {
  const referralLink = `${APP_URL}/?ref=${data.referralCode}`;
  const downloadUrl = `/download/${data.downloadToken}`;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* License card */}
      <Card title="License">
        <InfoRow label="Email" value={data.email} />
        <InfoRow label="License key" value={data.licenseKey} mono copyable />
        <div style={{ marginTop: 16 }}>
          <a
            href={downloadUrl}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              color: "var(--color-primary)",
              fontWeight: 600,
              fontSize: 14,
              textDecoration: "none",
            }}
          >
            Download installer <ExternalLink size={13} />
          </a>
        </div>
      </Card>

      {/* Affiliate card */}
      <Card title="Affiliate program — 50% commission" id="affiliate">
        <p style={{ color: "var(--color-text-muted)", fontSize: 13, marginBottom: 16, lineHeight: 1.65 }}>
          Share your link below. Every purchase through it earns you exactly 50% ($5 per sale at
          the current price), transferred to your Stripe account.
        </p>
        <InfoRow label="Your referral link" value={referralLink} copyable />

        <div
          style={{
            marginTop: 16,
            padding: "14px 18px",
            background: "var(--color-bg)",
            borderRadius: 8,
            border: "1px solid var(--color-border)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div>
            <p style={{ fontSize: 12, color: "var(--color-text-muted)", margin: "0 0 4px" }}>
              Total earned
            </p>
            <p style={{ fontSize: 22, fontWeight: 700, color: "var(--color-text)", margin: 0 }}>
              ${(data.totalEarnedCents / 100).toFixed(2)}
            </p>
          </div>
          {data.connectStatus === "active" ? (
            <span
              style={{
                fontSize: 12,
                color: "var(--color-success)",
                background: "rgba(72,187,120,0.1)",
                padding: "4px 10px",
                borderRadius: 100,
                fontWeight: 600,
              }}
            >
              Stripe connected
            </span>
          ) : (
            <a
              href={data.connectUrl ?? "/api/affiliate/connect"}
              style={{
                background: "#635bff",
                color: "#fff",
                padding: "8px 16px",
                borderRadius: 6,
                fontWeight: 600,
                fontSize: 13,
                textDecoration: "none",
              }}
            >
              Connect Stripe to receive payouts
            </a>
          )}
        </div>
      </Card>
    </div>
  );
}

function Card({
  title,
  children,
  id,
}: {
  title: string;
  children: React.ReactNode;
  id?: string;
}) {
  return (
    <div
      id={id}
      style={{
        background: "var(--color-bg-card)",
        border: "1px solid var(--color-border)",
        borderRadius: 12,
        padding: "24px 28px",
      }}
    >
      <h2
        style={{
          fontSize: 15,
          fontWeight: 600,
          color: "var(--color-text)",
          marginBottom: 20,
          paddingBottom: 14,
          borderBottom: "1px solid var(--color-border)",
        }}
      >
        {title}
      </h2>
      {children}
    </div>
  );
}

function InfoRow({
  label,
  value,
  mono = false,
  copyable = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
  copyable?: boolean;
}) {
  const [copied, setCopied] = useState(false);

  function copy() {
    navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div style={{ marginBottom: 14 }}>
      <p
        style={{
          fontSize: 11,
          fontWeight: 600,
          color: "var(--color-text-muted)",
          textTransform: "uppercase",
          letterSpacing: "0.07em",
          marginBottom: 4,
        }}
      >
        {label}
      </p>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <span
          style={{
            fontSize: mono ? 14 : 14,
            color: "var(--color-text)",
            fontFamily: mono ? "monospace" : "inherit",
            flex: 1,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {value}
        </span>
        {copyable && (
          <button
            onClick={copy}
            style={{
              background: "transparent",
              border: "none",
              cursor: "pointer",
              color: copied ? "var(--color-success)" : "var(--color-text-muted)",
              padding: 4,
              flexShrink: 0,
            }}
            title="Copy"
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
          </button>
        )}
      </div>
    </div>
  );
}
