"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { HardNavLink } from "@/components/HardNavLink";
import { Card, InfoRow, StatTile } from "@/components/ui/card";
import { ExternalLink, Check, Copy, Share2, Mail, MessageCircle } from "lucide-react";
import {
  saveLicenseKey,
  getSavedLicenseKey,
  clearSavedLicenseKey,
} from "@/lib/account-storage";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://chronosity.com";

interface ReferralEntry {
  date: string;
  commissionCents: number;
  payoutStatus: "pending" | "paid";
}

interface ReferralStats {
  totalReferrals: number;
  totalEarnedCents: number;
  pendingPayoutCents: number;
  paidOutCents: number;
}

export interface AccountData {
  email: string;
  licenseKey: string;
  downloadToken: string;
  referralCode: string;
  totalEarnedCents: number;
  connectStatus: string;
  connectUrl?: string;
  priceCents: number;
  commissionCents: number;
  referralStats: ReferralStats;
  referrals: ReferralEntry[];
}

type LookupStatus = "idle" | "loading" | "found" | "not_found" | "inactive" | "network_error";

export default function AccountPage() {
  const [key, setKey] = useState("");
  const [status, setStatus] = useState<LookupStatus>("idle");
  const [data, setData] = useState<AccountData | null>(null);

  const lookupKey = useCallback(async (licenseKey: string) => {
    setStatus("loading");
    try {
      const res = await fetch(`/api/account?key=${encodeURIComponent(licenseKey.trim())}`);
      if (res.status === 404) {
        setStatus("not_found");
        return;
      }
      if (res.status === 403) {
        setStatus("inactive");
        return;
      }
      if (!res.ok) {
        setStatus("network_error");
        return;
      }
      const json = await res.json();
      setData(json);
      saveLicenseKey(licenseKey);
      setStatus("found");
    } catch {
      setStatus("network_error");
    }
  }, []);

  useEffect(() => {
    const saved = getSavedLicenseKey();
    if (saved) {
      setKey(saved);
      lookupKey(saved);
    }
  }, [lookupKey]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    lookupKey(key);
  }

  function handleSignOut() {
    clearSavedLicenseKey();
    setKey("");
    setData(null);
    setStatus("idle");
  }

  return (
    <div style={{ maxWidth: 720, margin: "0 auto", padding: "64px 24px 80px" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          marginBottom: 8,
          gap: 16,
        }}
      >
        <h1
          style={{
            fontSize: 32,
            fontWeight: 700,
            color: "var(--color-text)",
            letterSpacing: "-0.02em",
            margin: 0,
          }}
        >
          My account
        </h1>
        {status === "found" && (
          <Button variant="ghost" size="sm" onClick={handleSignOut}>
            Sign out
          </Button>
        )}
      </div>
      <p style={{ color: "var(--color-text-muted)", marginBottom: 40, fontSize: 15 }}>
        Enter your license key to access your download link and affiliate program.
      </p>

      {status !== "found" && (
        <form
          onSubmit={handleSubmit}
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
          {status === "not_found" && (
            <p style={{ color: "#fc8181", fontSize: 13, marginBottom: 14 }}>
              Key not found. Check your purchase confirmation email.
            </p>
          )}
          {status === "inactive" && (
            <p style={{ color: "#fc8181", fontSize: 13, marginBottom: 14 }}>
              This license is no longer active. Contact support if you believe this is an error.
            </p>
          )}
          {status === "network_error" && (
            <p style={{ color: "#fc8181", fontSize: 13, marginBottom: 14 }}>
              Could not reach the server. Check your connection and try again.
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

function AccountDashboard({ data }: { data: AccountData }) {
  const referralLink = `${APP_URL}/?ref=${data.referralCode}`;
  const downloadUrl = `/download/${encodeURIComponent(data.downloadToken)}`;
  const commissionLabel = `$${(data.commissionCents / 100).toFixed(2)}`;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <Card title="License">
        <InfoRow label="Email" value={data.email} />
        <InfoRow label="License key" value={data.licenseKey} mono copyable />
        <div style={{ marginTop: 16 }}>
          <HardNavLink
            href={downloadUrl}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              color: "var(--color-primary)",
              fontWeight: 600,
              fontSize: 14,
              textDecoration: "none",
              cursor: "pointer",
            }}
          >
            Download installer <ExternalLink size={13} />
          </HardNavLink>
        </div>
      </Card>

      <Card title="Affiliate program — 50% commission" id="affiliate">
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 20 }}>
          <StatTile
            label="Referrals"
            value={String(data.referralStats.totalReferrals)}
          />
          <StatTile
            label="Total earned"
            value={`$${(data.referralStats.totalEarnedCents / 100).toFixed(2)}`}
            accent
          />
          <StatTile
            label="Pending payout"
            value={`$${(data.referralStats.pendingPayoutCents / 100).toFixed(2)}`}
          />
        </div>

        <OnboardingChecklist
          connectStatus={data.connectStatus}
          hasReferrals={data.referralStats.totalReferrals > 0}
        />

        <p
          style={{
            color: "var(--color-text-muted)",
            fontSize: 13,
            marginBottom: 16,
            lineHeight: 1.65,
          }}
        >
          Share your link below. Every purchase through it earns you exactly 50% ({commissionLabel}{" "}
          per sale at the current price), transferred to your Stripe account.
        </p>
        <InfoRow label="Your referral link" value={referralLink} copyable />

        <ShareToolkit referralLink={referralLink} commissionLabel={commissionLabel} />

        <ReferralHistory referrals={data.referrals} />

        <div
          style={{
            marginTop: 20,
            padding: "14px 18px",
            background: "var(--color-bg)",
            borderRadius: 8,
            border: "1px solid var(--color-border)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <div>
            <p style={{ fontSize: 12, color: "var(--color-text-muted)", margin: "0 0 4px" }}>
              Stripe payouts
            </p>
            <p style={{ fontSize: 14, color: "var(--color-text-muted)", margin: 0 }}>
              {data.connectStatus === "active"
                ? "Connected — commissions transfer automatically"
                : "Connect Stripe to receive payouts"}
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
              Connect Stripe
            </a>
          )}
        </div>
      </Card>
    </div>
  );
}

function OnboardingChecklist({
  connectStatus,
  hasReferrals,
}: {
  connectStatus: string;
  hasReferrals: boolean;
}) {
  const steps = [
    { label: "Connect Stripe for payouts", done: connectStatus === "active" },
    { label: "Copy your referral link", done: true },
    { label: "Share and earn your first referral", done: hasReferrals },
  ];

  return (
    <div
      style={{
        marginBottom: 20,
        padding: "16px 18px",
        background: "var(--color-bg)",
        borderRadius: 8,
        border: "1px solid var(--color-border)",
      }}
    >
      <p
        style={{
          fontSize: 12,
          fontWeight: 600,
          color: "var(--color-text-muted)",
          textTransform: "uppercase",
          letterSpacing: "0.07em",
          margin: "0 0 12px",
        }}
      >
        Getting started
      </p>
      <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 8 }}>
        {steps.map((step) => (
          <li
            key={step.label}
            style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 13 }}
          >
            <span
              style={{
                width: 18,
                height: 18,
                borderRadius: "50%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: step.done ? "rgba(72,187,120,0.15)" : "var(--color-bg-card)",
                border: step.done ? "none" : "1px solid var(--color-border)",
                flexShrink: 0,
              }}
            >
              {step.done && <Check size={11} color="var(--color-success)" />}
            </span>
            <span style={{ color: step.done ? "var(--color-text-muted)" : "var(--color-text)" }}>
              {step.label}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ShareToolkit({
  referralLink,
  commissionLabel,
}: {
  referralLink: string;
  commissionLabel: string;
}) {
  const templates = [
    {
      icon: Share2,
      label: "Twitter / X",
      text: `I sync files across my devices with Chronosity — no cloud, just my local network. Grab a lifetime license: ${referralLink}`,
    },
    {
      icon: Mail,
      label: "Email",
      text: `Hey — I've been using Chronosity to sync files between my computers over Wi-Fi (no cloud involved). Thought you might like it. Lifetime license here: ${referralLink}`,
    },
    {
      icon: MessageCircle,
      label: "Discord / chat",
      text: `Chronosity syncs folders over LAN — offline-first, encrypted, one-time purchase. ${commissionLabel} goes to me if you use my link: ${referralLink}`,
    },
  ];

  return (
    <div style={{ marginTop: 20 }}>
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
        Share toolkit
      </p>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {templates.map(({ icon: Icon, label, text }) => (
          <CopyTemplate key={label} icon={Icon} label={label} text={text} />
        ))}
      </div>
    </div>
  );
}

function CopyTemplate({
  icon: Icon,
  label,
  text,
}: {
  icon: React.ComponentType<{ size?: number }>;
  label: string;
  text: string;
}) {
  const [copied, setCopied] = useState(false);

  function copy() {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
        padding: "10px 14px",
        background: "var(--color-bg)",
        border: "1px solid var(--color-border)",
        borderRadius: 8,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
        <Icon size={16} />
        <span style={{ fontSize: 13, fontWeight: 600, color: "var(--color-text)" }}>{label}</span>
      </div>
      <button
        onClick={copy}
        type="button"
        style={{
          background: "transparent",
          border: "1px solid var(--color-border)",
          borderRadius: 6,
          padding: "4px 10px",
          fontSize: 12,
          color: copied ? "var(--color-success)" : "var(--color-text-muted)",
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          gap: 4,
          flexShrink: 0,
        }}
      >
        {copied ? <Check size={12} /> : <Copy size={12} />}
        {copied ? "Copied" : "Copy"}
      </button>
    </div>
  );
}

function ReferralHistory({ referrals }: { referrals: ReferralEntry[] }) {
  if (referrals.length === 0) {
    return (
      <p
        style={{
          marginTop: 20,
          fontSize: 13,
          color: "var(--color-text-muted)",
          fontStyle: "italic",
        }}
      >
        No referrals yet — share your link to start earning.
      </p>
    );
  }

  return (
    <div style={{ marginTop: 20 }}>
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
        Referral history
      </p>
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead>
            <tr>
              <th style={thStyle}>Date</th>
              <th style={thStyle}>Commission</th>
              <th style={thStyle}>Status</th>
            </tr>
          </thead>
          <tbody>
            {referrals.map((r, i) => (
              <tr key={i}>
                <td style={tdStyle}>{new Date(r.date).toLocaleDateString()}</td>
                <td style={tdStyle}>${(r.commissionCents / 100).toFixed(2)}</td>
                <td style={tdStyle}>
                  <StatusBadge status={r.payoutStatus} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: "pending" | "paid" }) {
  const isPaid = status === "paid";
  return (
    <span
      style={{
        fontSize: 11,
        fontWeight: 600,
        padding: "2px 8px",
        borderRadius: 100,
        background: isPaid ? "rgba(72,187,120,0.1)" : "rgba(237,137,54,0.1)",
        color: isPaid ? "var(--color-success)" : "#ed8936",
      }}
    >
      {isPaid ? "Paid" : "Pending"}
    </span>
  );
}

const thStyle: React.CSSProperties = {
  textAlign: "left",
  padding: "8px 12px",
  borderBottom: "1px solid var(--color-border)",
  color: "var(--color-text-muted)",
  fontWeight: 600,
  fontSize: 11,
  textTransform: "uppercase",
  letterSpacing: "0.05em",
};

const tdStyle: React.CSSProperties = {
  padding: "10px 12px",
  borderBottom: "1px solid var(--color-border)",
  color: "var(--color-text)",
};
