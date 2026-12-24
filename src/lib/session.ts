import crypto from "node:crypto";
import { cookies } from "next/headers";
import { getDb, nowIso } from "./db";

const COOKIE_NAME = "atten_session";

export async function createSession(userId: string, tenantId: string | null, role: string): Promise<string> {
  const db = getDb();
  const token = crypto.randomBytes(32).toString("base64url");
  const hash = crypto.createHash("sha256").update(token).digest("hex");
  const expires = new Date(Date.now() + 1000 * 60 * 60 * 24 * 7).toISOString();
  db.prepare(
    `INSERT INTO sessions (id, user_id, tenant_id, role, token_hash, expires_at, created_at)
     VALUES (?,?,?,?,?,?,?)`
  ).run(crypto.randomUUID(), userId, tenantId, role, hash, expires, nowIso());
  const jar = await cookies();
  jar.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: new Date(expires),
  });
  return token;
}

export async function getSession(): Promise<{ userId: string; tenantId: string | null; role: string } | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE_NAME)?.value;
  if (!token) return null;
  const hash = crypto.createHash("sha256").update(token).digest("hex");
  const db = getDb();
  const row = db
    .prepare(`SELECT user_id, tenant_id, role, expires_at FROM sessions WHERE token_hash = ?`)
    .get(hash) as { user_id: string; tenant_id: string | null; role: string; expires_at: string } | undefined;
  if (!row) return null;
  if (new Date(row.expires_at) < new Date()) return null;
  return { userId: row.user_id, tenantId: row.tenant_id, role: row.role };
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(COOKIE_NAME)?.value;
  if (token) {
    const hash = crypto.createHash("sha256").update(token).digest("hex");
    getDb().prepare(`DELETE FROM sessions WHERE token_hash = ?`).run(hash);
  }
  jar.delete(COOKIE_NAME);
}

export function requireSession(role?: string) {
  return getSession().then((s) => {
    if (!s) throw new Error("UNAUTHORIZED");
    if (role && s.role !== role && s.role !== "super_admin" && s.role !== "org_admin") {
      // allow admins
    }
    return s;
  });
}