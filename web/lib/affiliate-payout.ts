import type Stripe from "stripe";
import { getStripe } from "@/lib/stripe";
import { getSql } from "@/lib/db";

export interface PendingReferral {
  id: number;
  affiliate_id: number;
  purchase_id: number;
  commission_cents: number;
  stripe_connect_account_id: string;
}

export async function transferReferralCommission(
  stripe: Stripe,
  params: {
    commissionCents: number;
    destinationAccountId: string;
    purchaseId: number;
  }
): Promise<boolean> {
  try {
    await stripe.transfers.create({
      amount: params.commissionCents,
      currency: "usd",
      destination: params.destinationAccountId,
      transfer_group: `purchase_${params.purchaseId}`,
    });
    return true;
  } catch (err) {
    console.error("Stripe Connect transfer failed:", err);
    return false;
  }
}

export async function payoutReferral(
  affiliateId: number,
  purchaseId: number,
  commissionCents: number,
  connectAccountId: string
): Promise<boolean> {
  const sql = getSql();
  const stripe = getStripe();

  const success = await transferReferralCommission(stripe, {
    commissionCents,
    destinationAccountId: connectAccountId,
    purchaseId,
  });

  if (success) {
    await sql`
      UPDATE referrals SET payout_status = 'paid'
      WHERE affiliate_id = ${affiliateId} AND purchase_id = ${purchaseId}
    `;
  }

  return success;
}

export async function backfillPendingPayoutsForAffiliate(
  affiliateId: number
): Promise<{ attempted: number; paid: number }> {
  const sql = getSql();

  const [affiliate] = await sql`
    SELECT stripe_connect_account_id, connect_status
    FROM affiliates WHERE id = ${affiliateId}
  `;

  if (
    !affiliate ||
    affiliate.connect_status !== "active" ||
    !affiliate.stripe_connect_account_id
  ) {
    return { attempted: 0, paid: 0 };
  }

  const pending = await sql`
    SELECT id, affiliate_id, purchase_id, commission_cents
    FROM referrals
    WHERE affiliate_id = ${affiliateId} AND payout_status = 'pending'
  `;

  let paid = 0;
  for (const row of pending) {
    const success = await payoutReferral(
      row.affiliate_id,
      row.purchase_id,
      row.commission_cents,
      affiliate.stripe_connect_account_id
    );
    if (success) paid++;
  }

  return { attempted: pending.length, paid };
}

export async function backfillAllPendingPayouts(): Promise<{
  affiliatesProcessed: number;
  attempted: number;
  paid: number;
}> {
  const sql = getSql();

  const affiliates = await sql`
    SELECT id FROM affiliates
    WHERE connect_status = 'active' AND stripe_connect_account_id IS NOT NULL
  `;

  let attempted = 0;
  let paid = 0;

  for (const affiliate of affiliates) {
    const result = await backfillPendingPayoutsForAffiliate(affiliate.id);
    attempted += result.attempted;
    paid += result.paid;
  }

  return { affiliatesProcessed: affiliates.length, attempted, paid };
}
