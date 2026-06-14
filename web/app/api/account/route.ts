import { getSql } from "@/lib/db";
import { generateDownloadToken } from "@/lib/license";
import { randomBytes } from "node:crypto";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const sql = getSql();
  const key = new URL(req.url).searchParams.get("key");
  if (!key) return Response.json({ error: "key required" }, { status: 400 });

  // Look up license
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

  // Ensure affiliate record exists
  let [affiliate] = await sql`SELECT * FROM affiliates WHERE customer_id = ${row.customer_id}`;
  if (!affiliate) {
    const code = randomBytes(5).toString("hex");
    await sql`INSERT INTO affiliates (customer_id, referral_code) VALUES (${row.customer_id}, ${code}) ON CONFLICT DO NOTHING`;
    [affiliate] = await sql`SELECT * FROM affiliates WHERE customer_id = ${row.customer_id}`;
  }

  // Generate a fresh download token
  const downloadToken = generateDownloadToken(row.license_key);

  const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://chronosity.com";
  return Response.json({
    email: row.email,
    licenseKey: row.license_key,
    downloadToken,
    referralCode: affiliate.referral_code,
    totalEarnedCents: affiliate.total_earned_cents,
    connectStatus: affiliate.connect_status,
    connectUrl: affiliate.connect_status === "pending"
      ? `${APP_URL}/api/affiliate/connect?key=${encodeURIComponent(key)}`
      : undefined,
  });
}
