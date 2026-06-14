import { getStripe } from "@/lib/stripe";
import { getSql } from "@/lib/db";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://chronosity.com";

/** Called by Stripe after Connect onboarding completes. */
export async function GET(req: Request) {
  const stripe = getStripe();
  const sql = getSql();
  const accountId = new URL(req.url).searchParams.get("account");
  if (!accountId) return new Response("Missing account", { status: 400 });

  // Verify the account is actually onboarded
  const account = await stripe.accounts.retrieve(accountId);
  if (account.details_submitted) {
    await sql`
      UPDATE affiliates SET connect_status = 'active'
      WHERE stripe_connect_account_id = ${accountId}
    `;
  }

  return Response.redirect(`${APP_URL}/account#affiliate`, 302);
}
