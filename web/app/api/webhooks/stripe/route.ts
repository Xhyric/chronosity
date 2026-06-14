import type Stripe from "stripe";
import { getStripe } from "@/lib/stripe";
import { getSql } from "@/lib/db";
import { generateLicenseKey, generateDownloadToken } from "@/lib/license";
import { sendLicenseEmail } from "@/lib/email";
import { randomBytes } from "node:crypto";

// Required for raw body access (Stripe signature verification)
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const stripe = getStripe();
  const body = await req.text();
  const sig = req.headers.get("stripe-signature") ?? "";

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (err) {
    console.error("Webhook signature verification failed:", err);
    return new Response("Webhook Error", { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    await handlePurchase(session);
  }

  return new Response("OK");
}

async function handlePurchase(session: Stripe.Checkout.Session) {
  const sql = getSql();
  const stripe = getStripe();
  const email = session.customer_details?.email;
  if (!email) {
    console.error("No email on session", session.id);
    return;
  }

  // Idempotency: skip if session already processed
  const existing =
    await sql`SELECT id FROM purchases WHERE stripe_session_id = ${session.id}`;
  if (existing.length > 0) return;

  const ref = session.metadata?.ref ?? "";
  const amountCents = session.amount_total ?? 1000;

  // Upsert customer
  await sql`
    INSERT INTO customers (email, stripe_customer_id)
    VALUES (${email}, ${session.customer as string})
    ON CONFLICT (email) DO UPDATE SET stripe_customer_id = EXCLUDED.stripe_customer_id
  `;
  const [customer] =
    await sql`SELECT id FROM customers WHERE email = ${email}`;

  // Create purchase
  const [purchase] = await sql`
    INSERT INTO purchases (customer_id, amount_cents, stripe_payment_intent_id, stripe_session_id)
    VALUES (${customer.id}, ${amountCents}, ${session.payment_intent as string}, ${session.id})
    RETURNING id
  `;

  // Increment sold_count (Phase 4: early-bird counter)
  await sql`UPDATE pricing_tier SET sold_count = sold_count + 1 WHERE id = 1`;

  // Generate license key
  const licenseKey = generateLicenseKey();
  const [license] = await sql`
    INSERT INTO licenses (purchase_id, license_key)
    VALUES (${purchase.id}, ${licenseKey})
    RETURNING id
  `;

  // Create affiliate record for every buyer
  const referralCode = randomBytes(5).toString("hex");
  await sql`
    INSERT INTO affiliates (customer_id, referral_code)
    VALUES (${customer.id}, ${referralCode})
    ON CONFLICT (customer_id) DO NOTHING
  `;

  // Attribute affiliate commission if referral code is present
  if (ref) {
    const [affiliate] =
      await sql`SELECT id FROM affiliates WHERE referral_code = ${ref}`;
    if (affiliate && affiliate.id !== customer.id) {
      const commission = Math.floor(amountCents * 0.5);
      await sql`
        INSERT INTO referrals (affiliate_id, purchase_id, commission_cents)
        VALUES (${affiliate.id}, ${purchase.id}, ${commission})
      `;
      await sql`
        UPDATE affiliates SET total_earned_cents = total_earned_cents + ${commission}
        WHERE id = ${affiliate.id}
      `;
      // Transfer via Stripe Connect if affiliate has an active account
      const [aff] = await sql`
        SELECT stripe_connect_account_id, connect_status
        FROM affiliates WHERE id = ${affiliate.id}
      `;
      if (aff?.connect_status === "active" && aff.stripe_connect_account_id) {
        try {
          await stripe.transfers.create({
            amount: commission,
            currency: "usd",
            destination: aff.stripe_connect_account_id,
            transfer_group: `purchase_${purchase.id}`,
          });
          await sql`
            UPDATE referrals SET payout_status = 'paid'
            WHERE affiliate_id = ${affiliate.id} AND purchase_id = ${purchase.id}
          `;
        } catch (err) {
          console.error("Stripe Connect transfer failed:", err);
        }
      }
    }
  }

  // Send license email
  const downloadToken = generateDownloadToken(licenseKey);
  try {
    await sendLicenseEmail(email, licenseKey, downloadToken);
  } catch (err) {
    console.error("Failed to send license email:", err);
  }

  console.log(`License created: ${licenseKey} → ${email} (license ${license.id})`);
}
