import { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { ensureSeed, json, err } from "@/lib/api";
import crypto from "node:crypto";

export async function GET() {
  ensureSeed();
  const u = await getCurrentUser();
  if (!u?.tenantId) return err("unauthorized", 401);
  const rows = getDb()
    .prepare(
      `SELECT k.id, k.tenant_id, k.work_location_id, k.device_name, k.status, k.last_seen_at, k.created_at,
              wl.name AS location_name
         FROM kiosk_devices k
         LEFT JOIN work_locations wl ON wl.id = k.work_location_id
        WHERE k.tenant_id = ? ORDER BY k.created_at DESC`
    )
    .all(u.tenantId);
  return json({ kiosks: rows });
}

export async function POST(req: NextRequest) {
  ensureSeed();
  const u = await getCurrentUser();
  if (!u?.tenantId) return err("unauthorized", 401);
  if (!["org_admin","super_admin"].includes(u.role)) return err("forbidden", 403);
  const b = await req.json();
  const cred = crypto.randomBytes(24).toString("base64url");
  const id = crypto.randomUUID();
  getDb().prepare(`INSERT INTO kiosk_devices (id, tenant_id, work_location_id, device_name, credential_hash, credential_plain, status, created_at) VALUES (?,?,?,?,?,?,?,?)`)
    .run(id, u.tenantId, b.workLocationId, b.deviceName, crypto.createHash("sha256").update(cred).digest("hex"), cred, "active", new Date().toISOString());
  return json({ id, credential: cred }, 201);
}