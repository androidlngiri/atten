import { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { ensureSeed, json, err } from "@/lib/api";
import crypto from "node:crypto";

export async function GET() {
  ensureSeed();
  const u = await getCurrentUser();
  if (!u?.tenantId) return err("unauthorized", 401);
  const db = getDb();
  const rows = db.prepare(`
    SELECT e.id, e.employee_code, e.full_name, e.phone, e.designation,
           e.employment_status, e.joined_on, e.branch_id, e.department_id,
           b.name as branch_name, d.name as department_name,
           esa.shift_id, s.name as shift_name,
           esa.work_location_id, wl.name as work_location_name
    FROM employees e
    LEFT JOIN branches b ON b.id = e.branch_id
    LEFT JOIN departments d ON d.id = e.department_id
    LEFT JOIN employee_shift_assignments esa ON esa.id = (
      SELECT x.id FROM employee_shift_assignments x
       WHERE x.employee_id = e.id ORDER BY x.effective_from DESC LIMIT 1
    )
    LEFT JOIN shifts s ON s.id = esa.shift_id
    LEFT JOIN work_locations wl ON wl.id = esa.work_location_id
    WHERE e.tenant_id = ? ORDER BY e.full_name
  `).all(u.tenantId);
  return json({ employees: rows });
}

export async function POST(req: NextRequest) {
  ensureSeed();
  const u = await getCurrentUser();
  if (!u?.tenantId) return err("unauthorized", 401);
  if (!["org_admin","super_admin","hr_manager"].includes(u.role)) return err("forbidden", 403);
  try {
    const b = await req.json();
    const db = getDb();
    const empId = crypto.randomUUID();
    db.prepare(`INSERT INTO employees (id, tenant_id, employee_code, full_name, phone, branch_id, department_id, designation, employment_status, joined_on, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)`)
      .run(empId, u.tenantId, b.employeeCode, b.fullName, b.phone, b.branchId ?? null, b.departmentId ?? null, b.designation ?? null, "active", b.joinedOn ?? null, new Date().toISOString());
    // user + membership
    const uid = crypto.randomUUID();
    db.prepare(`INSERT INTO users (id, phone_e164, full_name, status, created_at) VALUES (?,?,?,?,?)`).run(uid, b.phone, b.fullName, "active", new Date().toISOString());
    db.prepare(`UPDATE employees SET user_id = ? WHERE id = ?`).run(uid, empId);
    db.prepare(`INSERT INTO tenant_memberships (id, tenant_id, user_id, employee_id, role, status, activated_at, invited_at) VALUES (?,?,?,?,?,?,?,?)`)
      .run(crypto.randomUUID(), u.tenantId, uid, empId, "employee", "active", new Date().toISOString(), new Date().toISOString());
    if (b.shiftId && b.workLocationId) {
      db.prepare(`INSERT INTO employee_shift_assignments (id, tenant_id, employee_id, shift_id, work_location_id, effective_from, weekdays) VALUES (?,?,?,?,?,?,?)`)
        .run(crypto.randomUUID(), u.tenantId, empId, b.shiftId, b.workLocationId, new Date().toISOString().slice(0,10), "1,2,3,4,5");
    }
    return json({ id: empId }, 201);
  } catch (e) {
    return err("bad request");
  }
}