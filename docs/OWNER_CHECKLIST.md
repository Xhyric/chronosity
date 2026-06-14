# Chronosity — Owner Checklist

Everything you need to do manually, once, in order. One step at a time.

---

## 1. Domain

1. Buy **chronosity.com** (or your preferred domain) at Namecheap, Cloudflare, or Porkbun (~$12/yr).

---

## 2. Neon database

2. Create a free account at [neon.tech](https://neon.tech).
3. Create a new project named **chronosity**.
4. Open the **SQL Editor** and paste + run the contents of `web/db/schema.sql`.
5. Copy the **Connection String** (it starts with `postgres://...`). You will need it in step 7.

---

## 3. Stripe

6. Create a Stripe account at [stripe.com](https://stripe.com).
7. In Stripe Dashboard → **Settings → Connect settings**, enable **Express** accounts for your platform.
8. Get your **Secret key** from Developers → API keys (starts with `sk_live_...`).
9. In Stripe Dashboard → **Webhooks**, add an endpoint pointing to:
   `https://chronosity.com/api/webhooks/stripe`
   Subscribe to the event: `checkout.session.completed`.
10. Copy the **Signing secret** for that webhook (starts with `whsec_...`).

---

## 4. Resend (email)

11. Create a free account at [resend.com](https://resend.com).
12. Add and verify your sending domain (e.g. `chronosity.com`).
13. Create an API key. Copy it (starts with `re_...`).

---

## 5. Vercel deployment

14. Push the repo to GitHub if you haven't already (`npm run push-to-github` or use the GitHub CLI).
15. Create a new project at [vercel.com](https://vercel.com) → **Import** your GitHub repo.
16. **Critical:** Set **Root Directory** to `web` (Project Settings → General → Root Directory → Edit → type `web` → Save).
    If you skip this, Vercel builds the repo root (the Tauri app) and fails with *"No Next.js version detected"*.
17. Set **Framework** to **Next.js** (should auto-detect once root directory is `web`).
18. Under **Environment Variables**, add every variable from `web/.env.example`:

| Variable | Value |
|----------|-------|
| `DATABASE_URL` | Neon connection string from step 5 |
| `STRIPE_SECRET_KEY` | Stripe secret key from step 8 |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhook signing secret from step 10 |
| `DOWNLOAD_TOKEN_SECRET` | Any random 32+ char string — run `openssl rand -hex 32` |
| `RESEND_API_KEY` | Resend API key from step 13 |
| `EMAIL_FROM` | `Chronosity <hello@chronosity.com>` |
| `NEXT_PUBLIC_APP_URL` | `https://chronosity.com` |
| `DOWNLOAD_URL_WINDOWS_SETUP` | GitHub Release download URL (fill after step 21) |
| `DOWNLOAD_URL_WINDOWS_MSI` | GitHub Release download URL (fill after step 21) |

19. Deploy. Vercel gives you a `*.vercel.app` URL to test with.

---

## 6. Connect your domain

20. In Vercel project → **Domains**, add `chronosity.com`.
21. Update your domain's DNS nameservers to point to Vercel (Vercel shows the exact records).

---

## 7. Publish the first installer

22. Build the Windows installer: `scripts\build-windows.bat` (requires MSVC tools).
23. Run `npm run website:sync-downloads` — it prints the installer file paths.
24. Create a GitHub Release (tag: `v0.1.0`) and upload the `.exe` and `.msi` files as assets.
25. Copy the download URLs and paste them into the Vercel environment variables:
    `DOWNLOAD_URL_WINDOWS_SETUP` and `DOWNLOAD_URL_WINDOWS_MSI`.
26. Redeploy Vercel (or it will pick up env var changes on next deploy).

---

## 8. Test end-to-end

27. Visit `https://chronosity.com/pricing`.
28. Use a Stripe test card (`4242 4242 4242 4242`, any future date, any CVC).
29. Confirm you receive the license email within a minute.
30. Click the download link, download the installer, install it.
31. Enter the license key in the app's **License** tab.
32. Confirm it activates.

---

## 9. Cleanup

33. Delete the `website/` folder manually (close any running dev servers first — the folder has locked binaries).
    Windows: close all terminals, then `rmdir /S /Q website` in CMD.

---

## Later (when you're ready)

- Switch Stripe to **live mode** (replace test API keys with live keys in Vercel).
- Enable **Stripe Connect** transfers to go out automatically when affiliates have completed onboarding.
- Build and publish the macOS (`.dmg`) and Linux (`.AppImage`, `.deb`) installers and add their download URLs as new Vercel env vars.
- Sign the Windows installer with an Authenticode certificate to remove the "unknown publisher" SmartScreen warning (optional, costs ~$100/yr from Sectigo or similar).
