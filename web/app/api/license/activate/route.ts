import { getSql } from "@/lib/db";

export async function POST(req: Request) {
  const sql = getSql();
  const body = await req.json().catch(() => null);
  if (!body?.key) {
    return Response.json({ error: "key required" }, { status: 400 });
  }

  const key: string = body.key.trim().toUpperCase();
  const deviceFingerprint: string = body.deviceFingerprint ?? "";

  const rows = await sql`
    SELECT l.id, l.status FROM licenses l WHERE l.license_key = ${key}
  `;
  if (rows.length === 0 || rows[0].status !== "active") {
    return Response.json({ valid: false, error: "Invalid or revoked license key" }, { status: 403 });
  }

  await sql`
    INSERT INTO activations (license_id, device_fingerprint)
    VALUES (${rows[0].id}, ${deviceFingerprint})
  `;

  return Response.json({ valid: true });
}
