import { getStripe } from "@/lib/stripe";
import { getSql } from "@/lib/db";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://chronosity.com";

/** Initiates Stripe Connect Express onboarding for an affiliate. */
export async function GET(req: Request) {
  const sql = getSql();
  const stripe = getStripe();
  const key = new URL(req.url).searchParams.get("key");
  if (!key) return new Response("key required", { status: 400 });

  // Verify license + get customer
  const rows = await sql`
    SELECT c.id as customer_id, a.id as affiliate_id, a.stripe_connect_account_id
    FROM licenses l
    JOIN purchases p ON p.id = l.purchase_id
    JOIN customers c ON c.id = p.customer_id
    LEFT JOIN affiliates a ON a.customer_id = c.id
    WHERE l.license_key = ${key.trim().toUpperCase()} AND l.status = 'active'
  `;
  if (rows.length === 0) return new Response("Invalid license", { status: 403 });
  const row = rows[0];

  // Create or reuse Connect account
  let accountId: string = row.stripe_connect_account_id;
  if (!accountId) {
    const account = await stripe.accounts.create({ type: "express" });
    accountId = account.id;
    await sql`
      UPDATE affiliates SET stripe_connect_account_id = ${accountId}
      WHERE id = ${row.affiliate_id}
    `;
  }

  // Create onboarding link
  const link = await stripe.accountLinks.create({
    account: accountId,
    refresh_url: `${APP_URL}/api/affiliate/connect?key=${encodeURIComponent(key)}`,
    return_url: `${APP_URL}/api/affiliate/callback?account=${accountId}`,
    type: "account_onboarding",
  });

  return Response.redirect(link.url, 302);
}
