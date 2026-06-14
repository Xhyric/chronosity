import { randomBytes, createHmac } from "node:crypto";

/** Generates a human-readable license key: CHRON-XXXXXX-XXXXXX-XXXXXX */
export function generateLicenseKey(): string {
  const segments = Array.from({ length: 3 }, () =>
    randomBytes(3).toString("hex").toUpperCase()
  );
  return `CHRON-${segments.join("-")}`;
}

interface TokenPayload {
  key: string;
  exp: number;
}

/** Creates a signed, URL-safe download token valid for 7 days */
export function generateDownloadToken(licenseKey: string): string {
  const payload = Buffer.from(
    JSON.stringify({ key: licenseKey, exp: Date.now() + 7 * 24 * 60 * 60 * 1000 })
  ).toString("base64url");
  const sig = hmac(payload);
  return `${payload}.${sig}`;
}

/** Verifies and decodes a download token. Returns null if invalid or expired. */
export function verifyDownloadToken(token: string): TokenPayload | null {
  try {
    const dot = token.lastIndexOf(".");
    if (dot < 0) return null;
    const payload = token.slice(0, dot);
    const sig = token.slice(dot + 1);
    if (sig !== hmac(payload)) return null;
    const data: TokenPayload = JSON.parse(
      Buffer.from(payload, "base64url").toString()
    );
    if (data.exp < Date.now()) return null;
    return data;
  } catch {
    return null;
  }
}

function hmac(data: string): string {
  const secret = process.env.DOWNLOAD_TOKEN_SECRET;
  if (!secret) throw new Error("DOWNLOAD_TOKEN_SECRET is not set");
  return createHmac("sha256", secret).update(data).digest("base64url");
}
