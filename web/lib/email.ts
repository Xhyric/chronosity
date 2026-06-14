import { Resend } from "resend";

let _resend: Resend | null = null;

function getResend() {
  if (!_resend) {
    const key = process.env.RESEND_API_KEY;
    if (!key) throw new Error("RESEND_API_KEY environment variable is required");
    _resend = new Resend(key);
  }
  return _resend;
}

const FROM = process.env.EMAIL_FROM ?? "Chronosity <hello@chronosity.com>";
const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://chronosity.com";

export async function sendLicenseEmail(
  to: string,
  licenseKey: string,
  downloadToken: string
) {
  const downloadUrl = `${APP_URL}/download/${encodeURIComponent(downloadToken)}`;
  await getResend().emails.send({
    from: FROM,
    to,
    subject: "Your Chronosity license — download inside",
    html: `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="background:#0f1117;color:#e8eaf0;font-family:Inter,sans-serif;max-width:560px;margin:0 auto;padding:40px 20px">
  <div style="text-align:center;margin-bottom:32px">
    <h1 style="color:#28c9f0;font-size:28px;margin:0">Chronosity</h1>
    <p style="color:#8a9bb0;margin:8px 0 0">LAN file sync, no cloud required</p>
  </div>
  <div style="background:#161c2a;border:1px solid #2a3448;border-radius:12px;padding:32px">
    <h2 style="color:#e8eaf0;margin:0 0 16px">Thanks for your purchase!</h2>
    <p style="color:#8a9bb0;margin:0 0 24px">
      Your lifetime license is ready. Keep this email — you'll need the key to activate the app.
    </p>

    <div style="background:#0f1117;border:1px solid #2a3448;border-radius:8px;padding:16px;margin-bottom:24px">
      <p style="color:#8a9bb0;font-size:12px;margin:0 0 8px;text-transform:uppercase;letter-spacing:0.05em">License Key</p>
      <p style="color:#28c9f0;font-size:20px;font-weight:700;font-family:monospace;letter-spacing:0.1em;margin:0">${licenseKey}</p>
    </div>

    <a href="${downloadUrl}" style="display:block;background:#28c9f0;color:#0a0f1a;text-align:center;padding:14px 24px;border-radius:8px;font-weight:700;font-size:16px;text-decoration:none;margin-bottom:24px">
      Download Chronosity
    </a>

    <p style="color:#8a9bb0;font-size:13px;margin:0">
      The download link is valid for 7 days. You can always log back in at
      <a href="${APP_URL}/account" style="color:#28c9f0">${APP_URL}/account</a>
      using your license key to get a new download link.
    </p>
  </div>

  <div style="text-align:center;margin-top:24px">
    <p style="color:#4a5568;font-size:12px">
      You also have a 50% affiliate link waiting at your account page.
      Share it and earn half of every sale you refer — forever.
    </p>
  </div>
</body>
</html>
    `.trim(),
  });
}

export async function sendAdminLoginEmail(to: string, loginUrl: string) {
  await getResend().emails.send({
    from: FROM,
    to,
    subject: "Sign in to Chronosity admin",
    html: `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="background:#0f1117;color:#e8eaf0;font-family:Inter,sans-serif;max-width:560px;margin:0 auto;padding:40px 20px">
  <div style="text-align:center;margin-bottom:32px">
    <h1 style="color:#28c9f0;font-size:28px;margin:0">Chronosity Admin</h1>
  </div>
  <div style="background:#161c2a;border:1px solid #2a3448;border-radius:12px;padding:32px">
    <h2 style="color:#e8eaf0;margin:0 0 16px">Sign in to your dashboard</h2>
    <p style="color:#8a9bb0;margin:0 0 24px">
      Click the button below to open the admin dashboard. This link expires in 15 minutes.
    </p>
    <a href="${loginUrl}" style="display:block;background:#28c9f0;color:#0a0f1a;text-align:center;padding:14px 24px;border-radius:8px;font-weight:700;font-size:16px;text-decoration:none;margin-bottom:24px">
      Sign in to admin
    </a>
    <p style="color:#8a9bb0;font-size:13px;margin:0">
      If you didn't request this, you can ignore this email.
    </p>
  </div>
</body>
</html>
    `.trim(),
  });
}
