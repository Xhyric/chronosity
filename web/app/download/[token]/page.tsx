import { verifyDownloadToken } from "@/lib/license";
import { HardNavLink } from "@/components/HardNavLink";
import { Download, Monitor, Apple, Terminal } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Download Chronosity" };

interface Props {
  params: Promise<{ token: string }>;
}

export default async function DownloadPage({ params }: Props) {
  const { token } = await params;
  const payload = verifyDownloadToken(token);

  if (!payload) {
    return (
      <div style={{ padding: "80px 24px", textAlign: "center" }}>
        <h1 style={{ fontSize: 28, fontWeight: 700, color: "var(--color-text)", marginBottom: 12 }}>
          Download link expired or invalid
        </h1>
        <p style={{ color: "var(--color-text-muted)", marginBottom: 24 }}>
          Download links are valid for 7 days. Log in with your license key to get a fresh link.
        </p>
        <a
          href="/account"
          style={{
            color: "var(--color-primary)",
            textDecoration: "none",
            fontWeight: 600,
            fontSize: 15,
          }}
        >
          Go to account →
        </a>
      </div>
    );
  }

  const encodedToken = encodeURIComponent(token);

  const installers = [
    {
      platform: "windows-x64-setup",
      icon: Monitor,
      label: "Windows",
      sublabel: "NSIS installer (.exe) — recommended",
      available: !!process.env.DOWNLOAD_URL_WINDOWS_SETUP,
    },
    {
      platform: "windows-x64-msi",
      icon: Monitor,
      label: "Windows MSI",
      sublabel: "WiX installer (.msi) — for enterprise/group policy",
      available: !!process.env.DOWNLOAD_URL_WINDOWS_MSI,
    },
    {
      platform: "macos",
      icon: Apple,
      label: "macOS",
      sublabel: "Coming soon",
      available: false,
    },
    {
      platform: "linux",
      icon: Terminal,
      label: "Linux",
      sublabel: "Coming soon",
      available: false,
    },
  ];

  return (
    <div style={{ maxWidth: 680, margin: "0 auto", padding: "64px 24px 80px" }}>
      <div style={{ textAlign: "center", marginBottom: 48 }}>
        <div
          style={{
            width: 56,
            height: 56,
            borderRadius: "50%",
            background: "rgba(40,201,240,0.1)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            margin: "0 auto 20px",
          }}
        >
          <Download size={24} color="var(--color-primary)" />
        </div>
        <h1
          style={{
            fontSize: 32,
            fontWeight: 700,
            color: "var(--color-text)",
            marginBottom: 12,
            letterSpacing: "-0.02em",
          }}
        >
          Download Chronosity
        </h1>
        <p style={{ color: "var(--color-text-muted)", fontSize: 15 }}>
          Choose your platform. After installing, enter your license key from your email.
        </p>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {installers.map(({ platform, icon: Icon, label, sublabel, available }) => (
          <div
            key={platform}
            style={{
              background: "var(--color-bg-card)",
              border: `1px solid ${available ? "var(--color-border)" : "var(--color-border)"}`,
              borderRadius: 10,
              padding: "20px 24px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 16,
              opacity: available ? 1 : 0.5,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <Icon size={22} color={available ? "var(--color-primary)" : "var(--color-text-muted)"} />
              <div>
                <p style={{ fontWeight: 600, color: "var(--color-text)", fontSize: 15, margin: 0 }}>
                  {label}
                </p>
                <p style={{ color: "var(--color-text-muted)", fontSize: 13, margin: 0 }}>
                  {sublabel}
                </p>
              </div>
            </div>
            {available ? (
              <HardNavLink
                href={`/api/download/${encodedToken}?platform=${platform}`}
                style={{
                  background: "var(--color-primary)",
                  color: "hsl(222,47%,8%)",
                  padding: "8px 18px",
                  borderRadius: 6,
                  fontWeight: 600,
                  fontSize: 13,
                  textDecoration: "none",
                  flexShrink: 0,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  cursor: "pointer",
                }}
              >
                <Download size={14} />
                Download
              </HardNavLink>
            ) : (
              <span
                style={{
                  fontSize: 12,
                  color: "var(--color-text-muted)",
                  background: "var(--color-bg-muted)",
                  padding: "5px 10px",
                  borderRadius: 6,
                  flexShrink: 0,
                }}
              >
                {platform.startsWith("windows") ? "Not published yet" : "Coming soon"}
              </span>
            )}
          </div>
        ))}
      </div>

      <div
        style={{
          marginTop: 32,
          padding: "16px 20px",
          background: "var(--color-bg-card)",
          border: "1px solid var(--color-border)",
          borderRadius: 8,
          fontSize: 13,
          color: "var(--color-text-muted)",
          lineHeight: 1.65,
        }}
      >
        <strong style={{ color: "var(--color-text)" }}>This link expires in 7 days.</strong> After
        that, visit{" "}
        <a href="/account" style={{ color: "var(--color-primary)" }}>
          your account
        </a>{" "}
        to generate a new one. Your license key never expires.
      </div>
    </div>
  );
}
