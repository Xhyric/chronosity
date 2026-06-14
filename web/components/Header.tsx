"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/pricing";

const NAV_LINKS = [
  { href: "/#features", label: "Features" },
  { href: "/pricing", label: "Pricing" },
  { href: "/affiliate", label: "Affiliate" },
  { href: "/faq", label: "FAQ" },
  { href: "/account", label: "Account" },
];

export function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [priceCents, setPriceCents] = useState(1000);

  useEffect(() => {
    fetch("/api/pricing")
      .then((r) => r.json())
      .then((d) => {
        if (typeof d.priceCents === "number") setPriceCents(d.priceCents);
      })
      .catch(() => {});
  }, []);

  return (
    <header
      style={{
        position: "sticky",
        top: 0,
        zIndex: 50,
        backgroundColor: "rgba(15, 17, 23, 0.85)",
        backdropFilter: "blur(12px)",
        borderBottom: "1px solid var(--color-border)",
      }}
    >
      <nav
        style={{
          maxWidth: 1120,
          margin: "0 auto",
          padding: "0 24px",
          height: 60,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 24,
        }}
      >
        <Link href="/" style={{ display: "flex", alignItems: "center", gap: 10, textDecoration: "none" }}>
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden>
            <circle cx="14" cy="14" r="13" stroke="var(--color-primary)" strokeWidth="2" />
            <path
              d="M14 7v7l4 4"
              stroke="var(--color-primary)"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span style={{ fontWeight: 700, fontSize: 17, color: "var(--color-text)" }}>
            Chronosity
          </span>
        </Link>

        {/* Desktop nav */}
        <div className="header-desktop-nav" style={{ display: "flex", alignItems: "center", gap: 4 }}>
          {NAV_LINKS.map((link) => (
            <NavLink key={link.href} href={link.href}>
              {link.label}
            </NavLink>
          ))}
          <div style={{ marginLeft: 12 }}>
            <Button as="a" href="/pricing" size="sm">
              Buy — {formatPrice(priceCents)}
            </Button>
          </div>
        </div>

        {/* Mobile menu button */}
        <button
          className="header-mobile-toggle"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          style={{
            display: "none",
            background: "transparent",
            border: "none",
            color: "var(--color-text)",
            cursor: "pointer",
            padding: 4,
          }}
        >
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </nav>

      {/* Mobile menu overlay */}
      {menuOpen && (
        <div
          className="header-mobile-menu"
          style={{
            display: "none",
            borderTop: "1px solid var(--color-border)",
            background: "var(--color-bg-card)",
            padding: "16px 24px 24px",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                style={{
                  padding: "10px 12px",
                  fontSize: 15,
                  color: "var(--color-text)",
                  textDecoration: "none",
                  borderRadius: 6,
                }}
              >
                {link.label}
              </a>
            ))}
            <div style={{ marginTop: 12 }}>
              <Button as="a" href="/pricing" size="lg" style={{ width: "100%" }}>
                Buy — {formatPrice(priceCents)}
              </Button>
            </div>
          </div>
        </div>
      )}

      <style jsx global>{`
        @media (max-width: 768px) {
          .header-desktop-nav {
            display: none !important;
          }
          .header-mobile-toggle {
            display: block !important;
          }
          .header-mobile-menu {
            display: block !important;
          }
        }
      `}</style>
    </header>
  );
}

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      style={{
        padding: "6px 12px",
        fontSize: 14,
        color: "var(--color-text-muted)",
        textDecoration: "none",
        borderRadius: 6,
        transition: "color 0.15s",
      }}
      onMouseEnter={(e) => (e.currentTarget.style.color = "var(--color-text)")}
      onMouseLeave={(e) => (e.currentTarget.style.color = "var(--color-text-muted)")}
    >
      {children}
    </a>
  );
}
