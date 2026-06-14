"use client";

import { useState } from "react";
import { Copy, Check } from "lucide-react";

export function Card({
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

export function InfoRow({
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
            fontSize: 14,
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
            type="button"
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
          </button>
        )}
      </div>
    </div>
  );
}

export function StatTile({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div
      style={{
        background: "var(--color-bg)",
        border: "1px solid var(--color-border)",
        borderRadius: 8,
        padding: "16px 18px",
        flex: 1,
        minWidth: 120,
      }}
    >
      <p style={{ fontSize: 12, color: "var(--color-text-muted)", margin: "0 0 6px" }}>
        {label}
      </p>
      <p
        style={{
          fontSize: 22,
          fontWeight: 700,
          color: accent ? "var(--color-primary)" : "var(--color-text)",
          margin: 0,
        }}
      >
        {value}
      </p>
    </div>
  );
}
