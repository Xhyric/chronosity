import { getSql } from "@/lib/db";
import { isAdminAuthenticated, adminUnauthorized } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!isAdminAuthenticated(req)) return adminUnauthorized();

  const sql = getSql();

  const rows = await sql`
    SELECT
      a.id,
      a.referral_code,
      a.connect_status,
      a.total_earned_cents,
      a.created_at,
      c.email,
      COUNT(r.id)::int AS referral_count
    FROM affiliates a
    JOIN customers c ON c.id = a.customer_id
    LEFT JOIN referrals r ON r.affiliate_id = a.id
    GROUP BY a.id, c.email
    ORDER BY a.total_earned_cents DESC, a.created_at DESC
    LIMIT 200
  `;

  return Response.json({
    affiliates: rows.map((row) => ({
      id: row.id,
      email: row.email,
      referralCode: row.referral_code,
      connectStatus: row.connect_status,
      totalEarnedCents: row.total_earned_cents,
      referralCount: row.referral_count,
      createdAt: row.created_at,
    })),
  });
}
