import { getSql } from "@/lib/db";
import { randomBytes } from "node:crypto";

export interface SiteAdmin {
  email: string;
  createdAt: Date;
}

export async function getSiteAdmin(): Promise<SiteAdmin | null> {
  const sql = getSql();
  const rows = await sql`SELECT email, created_at FROM site_admin WHERE id = 1`;
  if (rows.length === 0) return null;
  return { email: rows[0].email, createdAt: rows[0].created_at };
}

export async function isAdminSetupComplete(): Promise<boolean> {
  return (await getSiteAdmin()) !== null;
}

export async function createSiteAdmin(email: string): Promise<void> {
  const sql = getSql();
  const normalized = email.trim().toLowerCase();
  await sql`INSERT INTO site_admin (id, email) VALUES (1, ${normalized})`;
}

export async function createAdminLoginToken(): Promise<string> {
  const sql = getSql();
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000);
  await sql`
    INSERT INTO admin_login_tokens (token, expires_at) VALUES (${token}, ${expiresAt})
  `;
  // Clean up expired tokens occasionally
  await sql`DELETE FROM admin_login_tokens WHERE expires_at < NOW()`;
  return token;
}

export async function consumeAdminLoginToken(token: string): Promise<boolean> {
  const sql = getSql();
  const rows = await sql`
    DELETE FROM admin_login_tokens
    WHERE token = ${token} AND expires_at > NOW()
    RETURNING token
  `;
  return rows.length > 0;
}

export function maskAdminEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return "***@***";
  return `${local.slice(0, 2)}***@${domain}`;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}
