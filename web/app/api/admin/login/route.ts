import {
  buildAdminSessionCookie,
  createAdminSessionToken,
  clearAdminSessionCookie,
  isAdminAuthenticated,
} from "@/lib/admin-auth";
import {
  getSiteAdmin,
  isAdminSetupComplete,
  isValidEmail,
  maskAdminEmail,
  createAdminLoginToken,
} from "@/lib/admin-db";
import { sendAdminLoginEmail } from "@/lib/email";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://chronosity.com";

export async function GET(req: Request) {
  const admin = await getSiteAdmin();
  return Response.json({
    authenticated: isAdminAuthenticated(req),
    setupRequired: admin === null,
    adminEmailMasked: admin ? maskAdminEmail(admin.email) : null,
  });
}

export async function POST(req: Request) {
  if (!(await isAdminSetupComplete())) {
    return Response.json({ error: "Admin setup required" }, { status: 403 });
  }

  let body: { email?: string };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid body" }, { status: 400 });
  }

  const email = body.email?.trim().toLowerCase();
  if (!email || !isValidEmail(email)) {
    return Response.json({ error: "Valid email required" }, { status: 400 });
  }

  const admin = await getSiteAdmin();
  // Always respond the same way — don't reveal whether the email is registered
  if (admin && admin.email === email) {
    try {
      const token = await createAdminLoginToken();
      const loginUrl = `${APP_URL}/api/admin/verify?token=${encodeURIComponent(token)}`;
      await sendAdminLoginEmail(email, loginUrl);
    } catch (err) {
      console.error("Admin login email failed:", err);
      return Response.json({ error: "Could not send login email" }, { status: 503 });
    }
  }

  return Response.json({
    ok: true,
    message: "If that email is registered as admin, a sign-in link is on its way.",
  });
}

export async function DELETE() {
  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Set-Cookie": clearAdminSessionCookie(),
    },
  });
}
