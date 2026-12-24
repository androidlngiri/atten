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
    `SELECT s.*,
            (SELECT COUNT(DISTINCT esa.employee_id) FROM employee_shift_assignments esa
              WHERE esa.shift_id = s.id) AS employees
       FROM shifts s
      WHERE s.tenant_id = ? ORDER BY s.name`,
    [u.tenantId]
  );
  return json({ shifts: rows });
}

export async function POST(req: NextRequest) {
  await ensureSeed();
  const u = await getCurrentUser();
  if (!u?.tenantId) return err("unauthorized", 401);
  if (!["org_admin", "super_admin", "hr_manager"].includes(u.role)) return err("forbidden", 403);
  const b = await req.json();
  const id = crypto.randomUUID();
  await dbRun(
    `INSERT INTO shifts (id, tenant_id, name, start_time, end_time, grace_minutes, late_after_minutes, early_departure_minutes, overnight, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)`,
    [
      id,
      u.tenantId,
      b.name,
      b.startTime,
      b.endTime,
      Number(b.grace ?? 10),
      Number(b.lateAfter ?? 15),
      Number(b.earlyDeparture ?? 15),
      b.overnight ? 1 : 0,
      new Date().toISOString(),
    ]
  );
  return json({ id }, 201);
}
