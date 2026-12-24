import { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { dbAll, dbRun } from "@/lib/db";
import { ensureSeed, json, err } from "@/lib/api";
import crypto from "node:crypto";

export async function GET() {
  await ensureSeed();
  const u = await getCurrentUser();
  if (!u?.tenantId) return err("unauthorized", 401);
  const rows = await dbAll(
    `SELECT wl.*, b.name AS branch_name,
            (SELECT COUNT(*) FROM kiosk_devices k WHERE k.work_location_id = wl.id) AS kiosks,
            (SELECT COUNT(DISTINCT esa.employee_id) FROM employee_shift_assignments esa
              WHERE esa.work_location_id = wl.id) AS employees
       FROM work_locations wl
       LEFT JOIN branches b ON b.id = wl.branch_id
      WHERE wl.tenant_id = ? ORDER BY wl.name`,
    [u.tenantId]
  );
  return json({ locations: rows });
}

export async function POST(req: NextRequest) {
  await ensureSeed();
  const u = await getCurrentUser();
  if (!u?.tenantId) return err("unauthorized", 401);
  if (!["org_admin", "super_admin", "hr_manager"].includes(u.role)) return err("forbidden", 403);
  const b = await req.json();
  const id = crypto.randomUUID();
  await dbRun(
    `INSERT INTO work_locations (id, tenant_id, branch_id, name, type, latitude, longitude, geofence_radius_m, max_allowed_accuracy_m, status, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
    [
      id,
      u.tenantId,
      b.branchId ?? null,
      b.name,
      b.type ?? "office",
      Number(b.latitude),
      Number(b.longitude),
      Number(b.radius ?? 100),
      Number(b.maxAccuracy ?? 50),
      "active",
      new Date().toISOString(),
    ]
  );
  return json({ id }, 201);
}
