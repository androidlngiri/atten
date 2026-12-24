import { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { ensureSeed, json, err } from "@/lib/api";

/** One employee with everything a manager needs to drill into. */
export async function GET(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  ensureSeed();
  const u = await getCurrentUser();
  if (!u?.tenantId) return err("unauthorized", 401);
  const { id } = await ctx.params;

  // An employee may only open their own record.
  if (u.role === "employee" && u.employeeId !== id) return err("forbidden", 403);

  const db = getDb();
  const employee = db
    .prepare(
      `SELECT e.id, e.employee_code, e.full_name, e.phone, e.designation, e.employment_status,
              e.joined_on, e.created_at,
              b.id AS branch_id, b.name AS branch_name,
              d.id AS department_id, d.name AS department_name,
              esa.shift_id, s.name AS shift_name, s.start_time, s.end_time,
              esa.work_location_id, wl.name AS work_location_name, wl.type AS location_type
         FROM employees e
         LEFT JOIN branches b ON b.id = e.branch_id
         LEFT JOIN departments d ON d.id = e.department_id
         LEFT JOIN employee_shift_assignments esa ON esa.id = (
           SELECT x.id FROM employee_shift_assignments x
            WHERE x.employee_id = e.id ORDER BY x.effective_from DESC LIMIT 1
         )
         LEFT JOIN shifts s ON s.id = esa.shift_id
         LEFT JOIN work_locations wl ON wl.id = esa.work_location_id
        WHERE e.id = ? AND e.tenant_id = ?`
    )
    .get(id, u.tenantId) as Record<string, unknown> | undefined;
  if (!employee) return err("not found", 404);

  const events = db
    .prepare(
      `SELECT ae.*, wl.name AS location_name
         FROM attendance_events ae
         LEFT JOIN work_locations wl ON wl.id = ae.work_location_id
        WHERE ae.tenant_id = ? AND ae.employee_id = ?
        ORDER BY ae.server_recorded_at DESC LIMIT 50`
    )
    .all(u.tenantId, id);

  const corrections = db
    .prepare(
      `SELECT * FROM attendance_adjustment_requests
        WHERE tenant_id = ? AND employee_id = ?
        ORDER BY created_at DESC LIMIT 50`
    )
    .all(u.tenantId, id);

  return json({ employee, events, corrections });
}
