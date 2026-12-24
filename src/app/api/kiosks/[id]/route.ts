import { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { ensureSeed, json, err } from "@/lib/api";

/**
 * One kiosk, with its pairing credential so an admin can reopen the display.
 * The credential is the same value shown once at creation.
 */
export async function GET(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  ensureSeed();
  const u = await getCurrentUser();
  if (!u?.tenantId) return err("unauthorized", 401);
  if (!["org_admin", "super_admin"].includes(u.role)) return err("forbidden", 403);
  const { id } = await ctx.params;
  const row = getDb()
    .prepare(
      `SELECT k.id, k.device_name, k.status, k.last_seen_at, k.created_at,
              k.work_location_id, k.credential_plain AS credential,
              wl.name AS location_name
         FROM kiosk_devices k
         LEFT JOIN work_locations wl ON wl.id = k.work_location_id
        WHERE k.id = ? AND k.tenant_id = ?`
    )
    .get(id, u.tenantId);
  if (!row) return err("not found", 404);
  return json({ kiosk: row });
}
