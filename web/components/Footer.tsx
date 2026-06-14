"use client";

export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer
      style={{
        borderTop: "1px solid var(--color-border)",
        backgroundColor: "var(--color-bg-card)",
        padding: "48px 24px",
        marginTop: "auto",
      }}
    >
      <div
        style={{
          maxWidth: 1120,
          margin: "0 auto",
          display: "flex",
          flexWrap: "wrap",
          gap: 32,
          justifyContent: "space-between",
          alignItems: "flex-start",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
            <svg width="22" height="22" viewBox="0 0 28 28" fill="none" aria-hidden>
              <circle cx="14" cy="14" r="13" stroke="var(--color-primary)" strokeWidth="2" />
              <path
                d="M14 7v7l4 4"
                stroke="var(--color-primary)"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span style={{ fontWeight: 700, color: "var(--color-text)" }}>Chronosity</span>
          </div>
          <p style={{ color: "var(--color-text-muted)", fontSize: 13, maxWidth: 260 }}>
            Offline-first LAN file sync. No cloud in the sync path — ever.
          </p>
          <p style={{ color: "var(--color-text-muted)", fontSize: 12, marginTop: 16 }}>
            © {year} Chronosity. All rights reserved.
          </p>
        </div>

        <div style={{ display: "flex", gap: 48 }}>
          <FooterGroup
            title="Product"
            links={[
              { label: "Features", href: "/#features" },
              { label: "Pricing", href: "/pricing" },
              { label: "Affiliate", href: "/affiliate" },
              { label: "FAQ", href: "/faq" },
              { label: "Download", href: "/account" },
            ]}
          />
          <FooterGroup
            title="Account"
            links={[
              { label: "My License", href: "/account" },
              { label: "Affiliate Dashboard", href: "/account#affiliate" },
            ]}
          />
          <FooterGroup
            title="Legal"
            links={[
              { label: "Terms", href: "/terms" },
              { label: "Privacy", href: "/privacy" },
            ]}
          />
        </div>
      </div>
    </footer>
  );
}

function FooterGroup({
  title,
  links,
}: {
  title: string;
  links: { label: string; href: string }[];
}) {
  return (
    <div>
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
        {title}
      </p>
      <ul style={{ listStyle: "none", padding: 0, display: "flex", flexDirection: "column", gap: 8 }}>
        {links.map((l) => (
          <li key={l.href}>
            <a
              href={l.href}
              style={{
                fontSize: 14,
                color: "var(--color-text-muted)",
                textDecoration: "none",
                transition: "color 0.15s",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.color = "var(--color-text)")}
              onMouseLeave={(e) => (e.currentTarget.style.color = "var(--color-text-muted)")}
            >
              {l.label}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
