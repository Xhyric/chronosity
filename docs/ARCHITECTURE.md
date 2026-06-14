# Chronosity Architecture

## Two products. One repository.

```
chronosity/
├── src/ + src-tauri/     DESKTOP APP    — Tauri (Rust) + React/Vite
├── web/                  BUSINESS SITE  — Next.js + Neon + Stripe
├── docs/                 Specs and guides
└── scripts/              Build and release helpers
```

---

## Desktop app (`src/` + `src-tauri/`)

What it is: software people install on their computers.
Who uses it: paying customers, on their own machines.
Stack: Tauri 2 (Rust engine) + React 19 + Vite + Tailwind CSS v4.

The Rust engine (`src-tauri/src/`) handles:
- File system watching (notify)
- BLAKE3 hashing and SQLite metadata index
- mDNS peer discovery
- Mutual TLS sessions with certificate pinning
- Sync protocol (manifest exchange, chunked transfer, LWW conflicts)

The React UI (`src/`) handles:
- Browse, Devices, Activity, Settings, Connection Guide views
- IPC with the Rust engine via Tauri commands

Why Vite and not Next.js: Tauri loads a compiled static bundle into a native
webview. There is no server. Next.js requires a server runtime.

---

## Business site (`web/`)

What it is: the public-facing product website, checkout, and customer portal.
Who uses it: visitors, buyers, affiliates — in their web browser.
Stack: Next.js 15 (App Router) + TypeScript + Tailwind + Neon + Stripe.

Pages:
- `/`             Home — hero, features, pricing preview, affiliate pitch
- `/pricing`      Full pricing with early-bird counter
- `/faq`          Frequently asked questions
- `/terms`        Terms of service
- `/privacy`      Privacy policy
- `/success`      Post-checkout confirmation
- `/download/[token]`  Gated download page (requires valid purchase token)
- `/account`      Customer portal — license key, affiliate link, earnings

API routes (all in `web/app/api/`):
- `POST /api/checkout`              Create Stripe Checkout session
- `POST /api/webhooks/stripe`       Handle payment events, create license
- `GET  /api/download/[token]`      Serve signed download redirect
- `GET  /api/pricing`               Current price + spots remaining
- `POST /api/license/activate`      Validate key and record activation
- `GET  /api/affiliate/connect`     Start Stripe Connect onboarding
- `GET  /api/affiliate/callback`    Stripe Connect OAuth callback

Why Next.js and not Vite: SSR for SEO, API routes for webhooks and gated
downloads, server-side Stripe and Neon calls, no separate backend needed.

---

## Cloud services

| Service  | Purpose                                      | Used by     |
|----------|----------------------------------------------|-------------|
| Neon     | Customers, purchases, licenses, affiliates   | web/ only   |
| Stripe   | Checkout, Connect payouts                    | web/ only   |
| Vercel   | Hosts the web/ Next.js app                   | web/ only   |
| Resend   | License and receipt emails to buyers         | web/ only   |

The desktop sync engine never contacts these services.
Neon is only for business data (who paid, who referred whom) — not file data.

---

## Data flow: purchase to download

```
Visitor → chronosity.com (Next.js on Vercel)
  → /pricing: shows price + spots left (Neon query)
  → Stripe Checkout ($10 one-time)
  → Stripe webhook → Neon: create customer + purchase + license
  → Resend: email with gated download link (/download/TOKEN)
  → Buyer visits link → downloads installer
  → Installs app → uses license key to activate (Phase 6)
```

## Data flow: affiliate referral

```
Buyer visits /account → enters license key
  → sees referral link: chronosity.com/?ref=THEIR_CODE
  → shares link
  → new visitor buys via ref link
  → webhook attributes sale to affiliate
  → 50% transferred via Stripe Connect (or accumulated for payout)
```

---

## Environment variables

All live in Vercel project settings. Never in the repo.
See `web/.env.example` for the full list.

The desktop app has no environment variables at runtime.
It reads `CHRONOSITY_API_URL` at compile time only for license activation.
