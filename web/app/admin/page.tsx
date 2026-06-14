"use client";

import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { StatTile } from "@/components/ui/card";

interface Stats {
  totalAffiliates: number;
  connectedAffiliates: number;
  totalCommissionsCents: number;
  totalReferrals: number;
  paidCommissionsCents: number;
  pendingCommissionsCents: number;
  totalPurchases: number;
  totalRevenueCents: number;
}

interface AffiliateRow {
  id: number;
  email: string;
  referralCode: string;
  connectStatus: string;
  totalEarnedCents: number;
  referralCount: number;
  createdAt: string;
}

interface ReferralRow {
  id: number;
  affiliateEmail: string;
  referralCode: string;
  commissionCents: number;
  payoutStatus: string;
  createdAt: string;
}

type AuthState = "loading" | "setup" | "login" | "authenticated";

const inputStyle: React.CSSProperties = {
  width: "100%",
  background: "var(--color-bg)",
  border: "1px solid var(--color-border)",
  borderRadius: 6,
  padding: "10px 14px",
  color: "var(--color-text)",
  fontSize: 15,
  marginBottom: 16,
  outline: "none",
  boxSizing: "border-box",
};

const formCardStyle: React.CSSProperties = {
  background: "var(--color-bg-card)",
  border: "1px solid var(--color-border)",
  borderRadius: 12,
  padding: "24px 28px",
};

export default function AdminPage() {
  const searchParams = useSearchParams();
  const [authState, setAuthState] = useState<AuthState>("loading");
  const [adminEmailMasked, setAdminEmailMasked] = useState<string | null>(null);

  const [setupSecret, setSetupSecret] = useState("");
  const [setupEmail, setSetupEmail] = useState("");
  const [loginEmail, setLoginEmail] = useState("");
  const [loginSent, setLoginSent] = useState(false);

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [stats, setStats] = useState<Stats | null>(null);
  const [affiliates, setAffiliates] = useState<AffiliateRow[]>([]);
  const [referrals, setReferrals] = useState<ReferralRow[]>([]);
  const [payoutMessage, setPayoutMessage] = useState("");

  const loadDashboard = useCallback(async () => {
    const [statsRes, affRes, refRes] = await Promise.all([
      fetch("/api/admin/stats"),
      fetch("/api/admin/affiliates"),
      fetch("/api/admin/referrals"),
    ]);
    if (statsRes.ok) setStats(await statsRes.json());
    if (affRes.ok) {
      const data = await affRes.json();
      setAffiliates(data.affiliates ?? []);
    }
    if (refRes.ok) {
      const data = await refRes.json();
      setReferrals(data.referrals ?? []);
    }
  }, []);

  const checkAuth = useCallback(async () => {
    const res = await fetch("/api/admin/login");
    const data = await res.json();
    if (data.authenticated) {
      setAuthState("authenticated");
      loadDashboard();
      return;
    }
    if (data.setupRequired) {
      setAuthState("setup");
      return;
    }
    setAdminEmailMasked(data.adminEmailMasked ?? null);
    setAuthState("login");
  }, [loadDashboard]);

  useEffect(() => {
    const urlError = searchParams.get("error");
    if (urlError === "invalid_token") {
      setError("That sign-in link expired or was already used. Request a new one.");
    } else if (urlError === "missing_token") {
      setError("Invalid sign-in link.");
    }
    checkAuth();
  }, [checkAuth, searchParams]);

  async function handleSetup(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await fetch("/api/admin/setup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ setupSecret, email: setupEmail }),
    });
    const data = await res.json().catch(() => ({}));
    setLoading(false);
    if (!res.ok) {
      setError(typeof data.error === "string" ? data.error : "Setup failed");
      return;
    }
    setSetupSecret("");
    setSetupEmail("");
    setAdminEmailMasked(null);
    setAuthState("login");
    setLoginEmail(data.email ?? setupEmail);
    setLoginSent(false);
    setError("");
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setLoginSent(false);
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: loginEmail }),
    });
    const data = await res.json().catch(() => ({}));
    setLoading(false);
    if (!res.ok) {
      setError(typeof data.error === "string" ? data.error : "Could not send login email");
      return;
    }
    setLoginSent(true);
  }

  async function handleLogout() {
    await fetch("/api/admin/login", { method: "DELETE" });
    setAuthState("login");
    setStats(null);
    setAffiliates([]);
    setReferrals([]);
    setLoginSent(false);
  }

  async function handleRetryPayouts() {
    setPayoutMessage("Processing…");
    const res = await fetch("/api/admin/payouts/retry", { method: "POST" });
    const data = await res.json();
    if (!res.ok) {
      setPayoutMessage("Payout retry failed");
      return;
    }
    setPayoutMessage(
      `Processed ${data.affiliatesProcessed} affiliates — ${data.paid}/${data.attempted} payouts sent`
    );
    loadDashboard();
  }

  if (authState === "loading") {
    return (
      <div style={{ padding: "80px 24px", textAlign: "center", color: "var(--color-text-muted)" }}>
        Loading…
      </div>
    );
  }

  if (authState === "setup") {
    return (
      <div style={{ maxWidth: 440, margin: "80px auto", padding: "0 24px" }}>
        <h1 style={{ fontSize: 24, fontWeight: 700, color: "var(--color-text)", marginBottom: 8 }}>
          Set up admin
        </h1>
        <p style={{ color: "var(--color-text-muted)", fontSize: 14, marginBottom: 24, lineHeight: 1.6 }}>
          One-time setup. Enter your <code>ADMIN_SECRET</code> from Vercel, then choose the email
          you&apos;ll use to sign in. You won&apos;t need the secret again after this.
        </p>
        <form onSubmit={handleSetup} style={formCardStyle}>
          <label
            htmlFor="setup-secret"
            style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--color-text-muted)", marginBottom: 6 }}
          >
            Setup secret (from Vercel env)
          </label>
          <input
            id="setup-secret"
            type="password"
            value={setupSecret}
            onChange={(e) => setSetupSecret(e.target.value)}
            placeholder="ADMIN_SECRET value"
            required
            style={inputStyle}
          />
          <label
            htmlFor="setup-email"
            style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--color-text-muted)", marginBottom: 6 }}
          >
            Your admin email
          </label>
          <input
            id="setup-email"
            type="email"
            value={setupEmail}
            onChange={(e) => setSetupEmail(e.target.value)}
            placeholder="you@example.com"
            required
            style={inputStyle}
          />
          {error && <p style={{ color: "#fc8181", fontSize: 13, marginBottom: 12 }}>{error}</p>}
          <Button type="submit" disabled={loading} style={{ width: "100%" }}>
            {loading ? "Creating admin…" : "Create admin account"}
          </Button>
        </form>
      </div>
    );
  }

  if (authState === "login") {
    return (
      <div style={{ maxWidth: 440, margin: "80px auto", padding: "0 24px" }}>
        <h1 style={{ fontSize: 24, fontWeight: 700, color: "var(--color-text)", marginBottom: 8 }}>
          Admin sign in
        </h1>
        <p style={{ color: "var(--color-text-muted)", fontSize: 14, marginBottom: 24, lineHeight: 1.6 }}>
          {adminEmailMasked
            ? `Enter your admin email (${adminEmailMasked}) and we'll send a sign-in link.`
            : "Enter your admin email and we'll send a sign-in link."}
        </p>
        {loginSent ? (
          <div style={formCardStyle}>
            <p style={{ color: "var(--color-text)", fontSize: 15, margin: "0 0 8px", fontWeight: 600 }}>
              Check your email
            </p>
            <p style={{ color: "var(--color-text-muted)", fontSize: 14, margin: 0, lineHeight: 1.6 }}>
              If <strong style={{ color: "var(--color-text)" }}>{loginEmail}</strong> is the registered
              admin address, a sign-in link is on its way. It expires in 15 minutes.
            </p>
            <Button
              variant="outline"
              size="sm"
              style={{ marginTop: 20 }}
              onClick={() => setLoginSent(false)}
            >
              Use a different email
            </Button>
          </div>
        ) : (
          <form onSubmit={handleLogin} style={formCardStyle}>
            <input
              type="email"
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              placeholder="you@example.com"
              required
              style={inputStyle}
            />
            {error && <p style={{ color: "#fc8181", fontSize: 13, marginBottom: 12 }}>{error}</p>}
            <Button type="submit" disabled={loading} style={{ width: "100%" }}>
              {loading ? "Sending…" : "Email me a sign-in link"}
            </Button>
          </form>
        )}
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 1100, margin: "0 auto", padding: "48px 24px 80px" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 32,
          flexWrap: "wrap",
          gap: 16,
        }}
      >
        <h1 style={{ fontSize: 28, fontWeight: 700, color: "var(--color-text)", margin: 0 }}>
          Admin dashboard
        </h1>
        <div style={{ display: "flex", gap: 12 }}>
          <Button variant="outline" size="sm" onClick={loadDashboard}>
            Refresh
          </Button>
          <Button variant="ghost" size="sm" onClick={handleLogout}>
            Sign out
          </Button>
        </div>
      </div>

      {stats && (
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 32 }}>
          <StatTile label="Total revenue" value={`$${(stats.totalRevenueCents / 100).toFixed(2)}`} accent />
          <StatTile label="Purchases" value={String(stats.totalPurchases)} />
          <StatTile label="Affiliates" value={String(stats.totalAffiliates)} />
          <StatTile label="Referrals" value={String(stats.totalReferrals)} />
          <StatTile
            label="Commissions paid"
            value={`$${(stats.paidCommissionsCents / 100).toFixed(2)}`}
          />
          <StatTile
            label="Commissions pending"
            value={`$${(stats.pendingCommissionsCents / 100).toFixed(2)}`}
          />
        </div>
      )}

      <div
        style={{
          background: "var(--color-bg-card)",
          border: "1px solid var(--color-border)",
          borderRadius: 12,
          padding: "20px 24px",
          marginBottom: 32,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <div>
          <p style={{ fontWeight: 600, color: "var(--color-text)", margin: "0 0 4px" }}>
            Retry pending payouts
          </p>
          <p style={{ fontSize: 13, color: "var(--color-text-muted)", margin: 0 }}>
            Attempt Stripe transfers for all pending commissions on connected accounts.
          </p>
          {payoutMessage && (
            <p style={{ fontSize: 13, color: "var(--color-primary)", margin: "8px 0 0" }}>
              {payoutMessage}
            </p>
          )}
        </div>
        <Button onClick={handleRetryPayouts}>Run payout retry</Button>
      </div>

      <AdminTable
        title="Affiliates"
        columns={["Email", "Code", "Connect", "Referrals", "Earned", "Joined"]}
        rows={affiliates.map((a) => [
          a.email,
          a.referralCode,
          a.connectStatus,
          String(a.referralCount),
          `$${(a.totalEarnedCents / 100).toFixed(2)}`,
          new Date(a.createdAt).toLocaleDateString(),
        ])}
      />

      <div style={{ marginTop: 32 }}>
        <AdminTable
          title="Recent referrals"
          columns={["Date", "Affiliate", "Commission", "Status"]}
          rows={referrals.map((r) => [
            new Date(r.createdAt).toLocaleDateString(),
            r.affiliateEmail,
            `$${(r.commissionCents / 100).toFixed(2)}`,
            r.payoutStatus,
          ])}
        />
      </div>
    </div>
  );
}

function AdminTable({
  title,
  columns,
  rows,
}: {
  title: string;
  columns: string[];
  rows: string[][];
}) {
  return (
    <div
      style={{
        background: "var(--color-bg-card)",
        border: "1px solid var(--color-border)",
        borderRadius: 12,
        overflow: "hidden",
      }}
    >
      <h2
        style={{
          fontSize: 15,
          fontWeight: 600,
          color: "var(--color-text)",
          padding: "16px 20px",
          margin: 0,
          borderBottom: "1px solid var(--color-border)",
        }}
      >
        {title}
      </h2>
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead>
            <tr>
              {columns.map((col) => (
                <th key={col} style={thStyle}>
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} style={{ ...tdStyle, color: "var(--color-text-muted)" }}>
                  No data yet
                </td>
              </tr>
            ) : (
              rows.map((row, i) => (
                <tr key={i}>
                  {row.map((cell, j) => (
                    <td key={j} style={tdStyle}>
                      {cell}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const thStyle: React.CSSProperties = {
  textAlign: "left",
  padding: "10px 16px",
  borderBottom: "1px solid var(--color-border)",
  color: "var(--color-text-muted)",
  fontWeight: 600,
  fontSize: 11,
  textTransform: "uppercase",
  letterSpacing: "0.05em",
  whiteSpace: "nowrap",
};

const tdStyle: React.CSSProperties = {
  padding: "10px 16px",
  borderBottom: "1px solid var(--color-border)",
  color: "var(--color-text)",
  whiteSpace: "nowrap",
};
