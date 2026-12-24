import { NextRequest } from "next/server";
import { getSuperAdmin } from "@/lib/auth";
import { createSession } from "@/lib/session";
import { getDb } from "@/lib/db";
import { ensureSeed, json, err } from "@/lib/api";

/**
 * Sets which organization the platform owner works inside. The role stays
 * super_admin, so the admin console accepts the session. A null tenantId
 * returns to the platform page.
 */
export async function POST(req: NextRequest) {
  ensureSeed();
  const u = await getSuperAdmin();
  if (!u) return err("forbidden", 403);
  let body: { tenantId?: string | null };
  try {
    body = await req.json();
  } catch {
    return err("bad request");
  }
  const tenantId = body.tenantId ? String(body.tenantId) : null;
  if (tenantId) {
    const row = getDb().prepare(`SELECT id, status FROM tenants WHERE id = ?`).get(tenantId) as
      | { id: string; status: string }
      | undefined;
    if (!row) return err("unknown organization", 404);
    if (row.status !== "active") return err("organization is suspended", 409);
  }
  await createSession(u.userId, tenantId, "super_admin");
  return json({ ok: true, tenantId });
}
