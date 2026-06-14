# web/ — Chronosity Business Website

Next.js 15 + Tailwind + Neon + Stripe.

## Development

```bash
cd web
npm install
cp .env.example .env.local   # fill in your values
npm run dev
```

App opens at http://localhost:3000.

## Deploy to Vercel

1. Push the repo to GitHub (the `web/` folder must be committed).
2. Create a new Vercel project → Import Repository.
3. **Root Directory: `web`** — required. Project Settings → General → Root Directory → Edit → `web` → Save.
   Without this, Vercel builds the monorepo root (Tauri/Vite) and fails with *"No Next.js version detected"*.
4. Framework: **Next.js** (auto-detects once root is `web`).
5. Add all environment variables from `.env.example` in the Vercel dashboard.
6. Deploy.

Vercel auto-deploys on every push to `main`.

### Troubleshooting

| Error | Fix |
|-------|-----|
| No Next.js version detected | Set Root Directory to `web` |
| Build fails on env vars | Add DATABASE_URL, STRIPE_SECRET_KEY, etc. in Vercel, then redeploy |
| Stripe webhook 400 | Check STRIPE_WEBHOOK_SECRET matches your Stripe endpoint |

## Database setup

Before going live, run `db/schema.sql` in your Neon project:

1. Open [console.neon.tech](https://console.neon.tech)
2. Select your project → **SQL Editor**
3. Paste the contents of `web/db/schema.sql` and run

## Stripe webhook

1. Install Stripe CLI: https://stripe.com/docs/stripe-cli
2. `stripe listen --forward-to localhost:3000/api/webhooks/stripe`
3. Copy the webhook signing secret into `STRIPE_WEBHOOK_SECRET` in `.env.local`

In production, add a webhook endpoint in the Stripe dashboard pointing to
`https://yoursite.com/api/webhooks/stripe` for the `checkout.session.completed` event.
