import { NextRequest } from "next/server";
import { dbGet, dbRun } from "@/lib/db";
import { ensureSeed, json, err } from "@/lib/api";
import { issueChallenge } from "@/lib/qr";
import crypto from "node:crypto";

export async function GET(req: NextRequest) {
  await ensureSeed();
  const url = new URL(req.url);
  const kioskId = url.searchParams.get("kioskId");
  const credential = url.searchParams.get("credential");
  if (!kioskId || !credential) return err("missing params");
  const k = await dbGet<any>(`SELECT id, tenant_id, work_location_id, credential_hash, status FROM kiosk_devices WHERE id = ?`, [
    kioskId,
  ]);
  if (!k || k.status !== "active") return err("invalid kiosk", 403);
  if (crypto.createHash("sha256").update(credential).digest("hex") !== k.credential_hash) return err("invalid credential", 403);
  // policy ttl
  const pol = await dbGet<{ qr_ttl_seconds: number }>(
    `SELECT qr_ttl_seconds FROM attendance_policies WHERE tenant_id = ? AND (work_location_id = ? OR work_location_id IS NULL) ORDER BY work_location_id DESC LIMIT 1`,
    [k.tenant_id, k.work_location_id]
  );
  const ttl = pol?.qr_ttl_seconds ?? 30;
  const ch = await issueChallenge(k.tenant_id, k.work_location_id, k.id, ttl);
  await dbRun(`UPDATE kiosk_devices SET last_seen_at = ? WHERE id = ?`, [new Date().toISOString(), k.id]);
  return json({ token: ch.rawToken, expiresAt: ch.expiresAt, ttlSeconds: ttl, workLocationId: k.work_location_id });
}
