import {
  buildAdminSessionCookie,
  createAdminSessionToken,
} from "@/lib/admin-auth";
import { consumeAdminLoginToken, isAdminSetupComplete } from "@/lib/admin-db";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://chronosity.com";

export async function GET(req: Request) {
  const token = new URL(req.url).searchParams.get("token");
  if (!token) {
    return Response.redirect(`${APP_URL}/admin?error=missing_token`, 302);
  }

  if (!(await isAdminSetupComplete())) {
    return Response.redirect(`${APP_URL}/admin?error=not_configured`, 302);
  }

  const valid = await consumeAdminLoginToken(token);
  if (!valid) {
    return Response.redirect(`${APP_URL}/admin?error=invalid_token`, 302);
  }

  const sessionToken = createAdminSessionToken();
  return new Response(null, {
    status: 302,
    headers: {
      Location: `${APP_URL}/admin`,
      "Set-Cookie": buildAdminSessionCookie(sessionToken),
    },
  });
}
