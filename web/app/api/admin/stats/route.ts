import { getSql } from "@/lib/db";
import { isAdminAuthenticated, adminUnauthorized } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!isAdminAuthenticated(req)) return adminUnauthorized();

  const sql = getSql();

  const [affiliateStats] = await sql`
    SELECT
      COUNT(*)::int AS total_affiliates,
      COUNT(*) FILTER (WHERE connect_status = 'active')::int AS connected_affiliates,
      COALESCE(SUM(total_earned_cents), 0)::int AS total_commissions_cents
    FROM affiliates
  `;

  const [referralStats] = await sql`
    SELECT
      COUNT(*)::int AS total_referrals,
      COALESCE(SUM(commission_cents) FILTER (WHERE payout_status = 'paid'), 0)::int AS paid_cents,
      COALESCE(SUM(commission_cents) FILTER (WHERE payout_status = 'pending'), 0)::int AS pending_cents
    FROM referrals
  `;

  const [revenueStats] = await sql`
    SELECT
      COUNT(*)::int AS total_purchases,
      COALESCE(SUM(amount_cents), 0)::int AS total_revenue_cents
    FROM purchases
  `;

  return Response.json({
    totalAffiliates: affiliateStats.total_affiliates,
    connectedAffiliates: affiliateStats.connected_affiliates,
    totalCommissionsCents: affiliateStats.total_commissions_cents,
    totalReferrals: referralStats.total_referrals,
    paidCommissionsCents: referralStats.paid_cents,
    pendingCommissionsCents: referralStats.pending_cents,
    totalPurchases: revenueStats.total_purchases,
    totalRevenueCents: revenueStats.total_revenue_cents,
  });
}
