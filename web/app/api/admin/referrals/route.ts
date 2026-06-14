import { getSql } from "@/lib/db";
import { isAdminAuthenticated, adminUnauthorized } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!isAdminAuthenticated(req)) return adminUnauthorized();

  const sql = getSql();

  const rows = await sql`
    SELECT
      r.id,
      r.commission_cents,
      r.payout_status,
      r.created_at,
      c.email AS affiliate_email,
      a.referral_code
    FROM referrals r
    JOIN affiliates a ON a.id = r.affiliate_id
    JOIN customers c ON c.id = a.customer_id
    ORDER BY r.created_at DESC
    LIMIT 100
  `;

  return Response.json({
    referrals: rows.map((row) => ({
      id: row.id,
      affiliateEmail: row.affiliate_email,
      referralCode: row.referral_code,
      commissionCents: row.commission_cents,
      payoutStatus: row.payout_status,
      createdAt: row.created_at,
    })),
  });
}
