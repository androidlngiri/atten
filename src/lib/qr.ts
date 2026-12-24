import crypto from "node:crypto";
import { dbGet, dbRun, nowIso } from "./db";

export async function issueChallenge(
  tenantId: string,
  workLocationId: string,
  kioskDeviceId: string,
  ttlSeconds: number
): Promise<{ rawToken: string; challengeId: string; expiresAt: string }> {
  const rawToken = crypto.randomBytes(24).toString("base64url");
  const hash = crypto.createHash("sha256").update(rawToken).digest("hex");
  const issued = nowIso();
  const expires = new Date(Date.now() + ttlSeconds * 1000).toISOString();
  const id = crypto.randomUUID();
  await dbRun(
    `INSERT INTO qr_challenges (id, tenant_id, work_location_id, kiosk_device_id, token_hash, issued_at, expires_at, status) VALUES (?,?,?,?,?,?,?,?)`,
    [id, tenantId, workLocationId, kioskDeviceId, hash, issued, expires, "active"]
  );
  return { rawToken, challengeId: id, expiresAt: expires };
}

export async function findChallenge(rawToken: string): Promise<
  { id: string; tenant_id: string; work_location_id: string; kiosk_device_id: string; expires_at: string; status: string } | null
> {
  const hash = crypto.createHash("sha256").update(rawToken).digest("hex");
  const row = await dbGet<{
    id: string;
    tenant_id: string;
    work_location_id: string;
    kiosk_device_id: string;
    expires_at: string;
    status: string;
  }>(`SELECT id, tenant_id, work_location_id, kiosk_device_id, expires_at, status FROM qr_challenges WHERE token_hash = ?`, [hash]);
  if (!row) return null;
  return row;
}
