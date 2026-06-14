import {
  createSiteAdmin,
  getSiteAdmin,
  isAdminSetupComplete,
  isValidEmail,
} from "@/lib/admin-db";

function verifySetupSecret(secret: string | undefined): boolean {
  const expected = process.env.ADMIN_SECRET;
  if (!expected || expected.length < 16) return false;
  return secret === expected;
}

export async function POST(req: Request) {
  if (await isAdminSetupComplete()) {
    return Response.json({ error: "Admin already configured" }, { status: 409 });
  }

  let body: { setupSecret?: string; email?: string };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid body" }, { status: 400 });
  }

  if (!verifySetupSecret(body.setupSecret)) {
    return Response.json({ error: "Invalid setup secret" }, { status: 401 });
  }

  const email = body.email?.trim().toLowerCase();
  if (!email || !isValidEmail(email)) {
    return Response.json({ error: "Valid email required" }, { status: 400 });
  }

  try {
    await createSiteAdmin(email);
    return Response.json({ ok: true, email });
  } catch (err) {
    console.error("Admin setup error:", err);
    return Response.json({ error: "Setup failed" }, { status: 500 });
  }
}

export async function GET() {
  const admin = await getSiteAdmin();
  return Response.json({
    setupRequired: admin === null,
    adminEmail: admin?.email ?? null,
  });
}
