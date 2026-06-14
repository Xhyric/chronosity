# Chronosity — Owner Checklist

Everything you need to do manually, once, in order. One step at a time.

**Stripe comes last.** The webhook must point at `https://chronosity.com/...`, which only works once your domain is live on Vercel. Deploy the site, connect the domain, and publish installers first — then wire up Stripe.

---

## 1. Domain

1. Buy **chronosity.com** (or your preferred domain) at Namecheap, Cloudflare, or Porkbun (~$12/yr).

---

## 2. Neon database

2. Create a free account at [neon.tech](https://neon.tech).
3. Create a new project named **chronosity**.
4. Open the **SQL Editor** and paste + run the contents of `web/db/schema.sql`.
5. Copy the **Connection String** (it starts with `postgres://...`). You will need it in step 11.

---

## 3. Resend (email)

6. Create a free account at [resend.com](https://resend.com).
7. Add and verify your sending domain (e.g. `chronosity.com`).
8. Create an API key. Copy it (starts with `re_...`).

---

## 4. Vercel deployment

9. Push the repo to GitHub if you haven't already (`scripts\push-to-github.ps1` or the GitHub CLI).
10. Create a new project at [vercel.com](https://vercel.com) → **Import** your GitHub repo.
11. **Critical:** Set **Root Directory** to `web` (Project Settings → General → Root Directory → Edit → type `web` → Save).
    If you skip this, Vercel builds the repo root (the Tauri app) and fails with *"No Next.js version detected"*.
12. Set **Framework** to **Next.js** (should auto-detect once root directory is `web`).
13. Under **Environment Variables**, add these now (skip the Stripe ones until step 25):

| Variable | Value |
|----------|-------|
| `DATABASE_URL` | Neon connection string from step 5 |
| `DOWNLOAD_TOKEN_SECRET` | Any random 32+ char string — run `openssl rand -hex 32` |
| `RESEND_API_KEY` | Resend API key from step 8 |
| `EMAIL_FROM` | `Chronosity <hello@chronosity.com>` |
| `NEXT_PUBLIC_APP_URL` | `https://chronosity.com` |
| `DOWNLOAD_URL_WINDOWS_SETUP` | GitHub Release download URL (fill after step 20) |
| `DOWNLOAD_URL_WINDOWS_MSI` | GitHub Release download URL (fill after step 20) |

14. Deploy. Vercel gives you a `*.vercel.app` URL. The marketing site and pricing page work; checkout is disabled until Stripe is configured in step 25.

---

## 5. Connect your domain

15. In Vercel project → **Domains**, add `chronosity.com`.
16. Update your domain's DNS nameservers to point to Vercel (Vercel shows the exact records).
17. Wait for DNS to propagate. Confirm `https://chronosity.com` loads your site.

---

## 6. Publish the first installer

18. Build the Windows installer: `scripts\build-windows.bat` (requires MSVC tools).
19. Run `npm run sync-downloads` — it prints the installer file paths.
20. Create a GitHub Release (tag: `v0.1.0`) and upload the `.exe` and `.msi` files as assets.
21. Copy the download URLs and paste them into the Vercel environment variables:
    `DOWNLOAD_URL_WINDOWS_SETUP` and `DOWNLOAD_URL_WINDOWS_MSI`.
22. Redeploy Vercel (or it will pick up env var changes on next deploy).

---

## 7. Stripe (after domain is live)

Now `https://chronosity.com` resolves, so the webhook URL works.

23. Create a Stripe account at [stripe.com](https://stripe.com) (or use your existing one).
24. In Stripe Dashboard → **Settings → Connect settings**, enable **Express** accounts for your platform.
25. Get your **Secret key** from Developers → API keys. Start with **test mode** (`sk_test_...`) for your first end-to-end test.
26. In Stripe Dashboard → **Webhooks**, add an endpoint pointing to:
    `https://chronosity.com/api/webhooks/stripe`
    Subscribe to the event: `checkout.session.completed`.
27. Copy the **Signing secret** for that webhook (starts with `whsec_...`).
28. In Vercel → **Environment Variables**, add:

| Variable | Value |
|----------|-------|
| `STRIPE_SECRET_KEY` | Stripe secret key from step 25 |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhook signing secret from step 27 |

29. Redeploy Vercel so the new env vars take effect.

---

## 8. Test end-to-end

30. Visit `https://chronosity.com/pricing`.
31. Use a Stripe test card (`4242 4242 4242 4242`, any future date, any CVC).
32. Confirm you receive the license email within a minute.
33. Click the download link, download the installer, install it.
34. Enter the license key in the app's **License** tab.
35. Confirm it activates.

---

## Later (when you're ready)

- Switch Stripe to **live mode** (replace test API keys with live keys in Vercel).
- Enable **Stripe Connect** transfers to go out automatically when affiliates have completed onboarding.
- Build and publish the macOS (`.dmg`) and Linux (`.AppImage`, `.deb`) installers and add their download URLs as new Vercel env vars.
- Sign the Windows installer with an Authenticode certificate to remove the "unknown publisher" SmartScreen warning (optional, costs ~$100/yr from Sectigo or similar).
