import { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { dbAll, dbRun } from "@/lib/db";
import { ensureSeed, json, err } from "@/lib/api";
import crypto from "node:crypto";
import { audit } from "@/lib/audit";

export async function GET() {
  await ensureSeed();
  const u = await getCurrentUser();
  if (!u?.tenantId) return err("unauthorized", 401);
  const rows = await dbAll(
    `SELECT b.*,
            (SELECT COUNT(*) FROM employees e WHERE e.branch_id = b.id) AS employees,
            (SELECT COUNT(*) FROM work_locations wl WHERE wl.branch_id = b.id) AS locations
       FROM branches b
      WHERE b.tenant_id = ? ORDER BY b.name`,
    [u.tenantId]
  );
  return json({ branches: rows });
}

export async function POST(req: NextRequest) {
  await ensureSeed();
  const u = await getCurrentUser();
  if (!u?.tenantId) return err("unauthorized", 401);
  if (!["org_admin", "super_admin", "hr_manager"].includes(u.role)) return err("forbidden", 403);
  try {
    const b = await req.json();
    const id = crypto.randomUUID();
    await dbRun(`INSERT INTO branches (id, tenant_id, name, code, address, status, created_at) VALUES (?,?,?,?,?,?,?)`, [
      id,
      u.tenantId,
      b.name,
      b.code,
      b.address ?? null,
      "active",
      new Date().toISOString(),
    ]);
    await audit({ tenantId: u.tenantId, actorUserId: u.userId, action: "branch.create", entityType: "branch", entityId: id, after: b });
    return json({ id }, 201);
  } catch (e) {
    return err("bad request");
  }
}
