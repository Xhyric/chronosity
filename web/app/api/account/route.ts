import { getSql } from "@/lib/db";
import { generateDownloadToken } from "@/lib/license";
import { getPricingData } from "@/lib/pricing";
import { randomBytes } from "node:crypto";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const sql = getSql();
  const key = new URL(req.url).searchParams.get("key");
  if (!key) return Response.json({ error: "key required" }, { status: 400 });

  const rows = await sql`
    SELECT l.id, l.license_key, l.status,
           c.email, c.id as customer_id
    FROM licenses l
    JOIN purchases p ON p.id = l.purchase_id
    JOIN customers c ON c.id = p.customer_id
    WHERE l.license_key = ${key.trim().toUpperCase()}
  `;
  if (rows.length === 0) {
    return Response.json({ error: "Key not found" }, { status: 404 });
  }
  const row = rows[0];
  if (row.status !== "active") {
    return Response.json({ error: "License is not active" }, { status: 403 });
  }

  let [affiliate] = await sql`SELECT * FROM affiliates WHERE customer_id = ${row.customer_id}`;
  if (!affiliate) {
    const code = randomBytes(5).toString("hex");
    await sql`INSERT INTO affiliates (customer_id, referral_code) VALUES (${row.customer_id}, ${code}) ON CONFLICT DO NOTHING`;
    [affiliate] = await sql`SELECT * FROM affiliates WHERE customer_id = ${row.customer_id}`;
  }

  const referralRows = await sql`
    SELECT r.commission_cents, r.payout_status, r.created_at
    FROM referrals r
    WHERE r.affiliate_id = ${affiliate.id}
    ORDER BY r.created_at DESC
    LIMIT 50
  `;

  let pendingPayoutCents = 0;
  let paidOutCents = 0;
  for (const ref of referralRows) {
    if (ref.payout_status === "paid") {
      paidOutCents += ref.commission_cents;
    } else {
      pendingPayoutCents += ref.commission_cents;
    }
  }

  const downloadToken = generateDownloadToken(row.license_key);
  const pricing = await getPricingData();
  const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://chronosity.com";

  return Response.json({
    email: row.email,
    licenseKey: row.license_key,
    downloadToken,
    referralCode: affiliate.referral_code,
    totalEarnedCents: affiliate.total_earned_cents,
    connectStatus: affiliate.connect_status,
    connectUrl:
      affiliate.connect_status === "pending"
        ? `${APP_URL}/api/affiliate/connect?key=${encodeURIComponent(key)}`
        : undefined,
    priceCents: pricing.priceCents,
    commissionCents: Math.floor(pricing.priceCents * 0.5),
    referralStats: {
      totalReferrals: referralRows.length,
      totalEarnedCents: affiliate.total_earned_cents,
      pendingPayoutCents,
      paidOutCents,
    },
    referrals: referralRows.map((r) => ({
      date: r.created_at,
      commissionCents: r.commission_cents,
      payoutStatus: r.payout_status as "pending" | "paid",
    })),
  });
}
