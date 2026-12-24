import { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { dbAll } from "@/lib/db";
import { ensureSeed, json, err } from "@/lib/api";

export async function GET(req: NextRequest) {
  await ensureSeed();
  const u = await getCurrentUser();
  if (!u?.tenantId) return err("unauthorized", 401);
  const url = new URL(req.url);
  let employeeId = url.searchParams.get("employeeId");
  if (u.role === "employee") {
    if (!u.employeeId) return err("no employee", 403);
    employeeId = u.employeeId;
  }
  if (!employeeId) {
    // admin: return all for tenant with limit
    const rows = await dbAll(
      `SELECT ae.*, e.full_name, e.employee_code, wl.name as location_name
       FROM attendance_events ae
       JOIN employees e ON e.id = ae.employee_id
       LEFT JOIN work_locations wl ON wl.id = ae.work_location_id
       WHERE ae.tenant_id = ? ORDER BY ae.server_recorded_at DESC LIMIT 200`,
      [u.tenantId]
    );
    return json({ events: rows });
  }
  const rows = await dbAll(
    `SELECT ae.*, wl.name as location_name
     FROM attendance_events ae
     LEFT JOIN work_locations wl ON wl.id = ae.work_location_id
     WHERE ae.tenant_id = ? AND ae.employee_id = ? ORDER BY ae.server_recorded_at DESC LIMIT 500`,
    [u.tenantId, employeeId]
  );
  return json({ events: rows });
}
