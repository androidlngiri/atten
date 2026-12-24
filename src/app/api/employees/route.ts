import { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { dbAll, dbGet, dbRun } from "@/lib/db";
import { json, err } from "@/lib/api";
import { normalizePhone } from "@/lib/phone";
import crypto from "node:crypto";

export async function GET() {
  const u = await getCurrentUser();
  if (!u?.tenantId) return err("unauthorized", 401);
  const rows = await dbAll(
    `SELECT e.id, e.employee_code, e.full_name, e.phone, e.designation,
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
     WHERE e.tenant_id = ? ORDER BY e.full_name`,
    [u.tenantId]
  );
  return json({ employees: rows });
}

export async function POST(req: NextRequest) {
  const u = await getCurrentUser();
  if (!u?.tenantId) return err("unauthorized", 401);
  if (!["org_admin", "super_admin", "hr_manager"].includes(u.role)) return err("forbidden", 403);
  try {
    const b = await req.json();
    const phone = normalizePhone(String(b.phone ?? ""));
    if (!phone) return err("phone must be a 10 digit Nepali mobile number");
    const fullName = String(b.fullName ?? "").trim();
    const employeeCode = String(b.employeeCode ?? "").trim();
    if (!fullName || !employeeCode) return err("name and employee code required");
    const taken = await dbGet(`SELECT id FROM employees WHERE tenant_id = ? AND phone = ?`, [u.tenantId, phone]);
    if (taken) return err("another employee already uses this phone", 409);
    const empId = crypto.randomUUID();
    await dbRun(
      `INSERT INTO employees (id, tenant_id, employee_code, full_name, phone, branch_id, department_id, designation, employment_status, joined_on, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
      [
        empId,
        u.tenantId,
        employeeCode,
        fullName,
        phone,
        b.branchId ?? null,
        b.departmentId ?? null,
        b.designation ?? null,
        "active",
        b.joinedOn ?? null,
        new Date().toISOString(),
      ]
    );
    // user + membership: reuse the account when this phone already signs in elsewhere
    const existingUser = await dbGet<{ id: string }>(`SELECT id FROM users WHERE phone_e164 = ?`, [phone]);
    const uid = existingUser?.id ?? crypto.randomUUID();
    if (!existingUser) {
      await dbRun(`INSERT INTO users (id, phone_e164, full_name, status, created_at) VALUES (?,?,?,?,?)`, [
        uid, phone, fullName, "active", new Date().toISOString(),
      ]);
    }
    await dbRun(`UPDATE employees SET user_id = ? WHERE id = ?`, [uid, empId]);
    await dbRun(
      `INSERT INTO tenant_memberships (id, tenant_id, user_id, employee_id, role, status, activated_at, invited_at) VALUES (?,?,?,?,?,?,?,?)`,
      [crypto.randomUUID(), u.tenantId, uid, empId, "employee", "active", new Date().toISOString(), new Date().toISOString()]
    );
    if (b.shiftId && b.workLocationId) {
      await dbRun(
        `INSERT INTO employee_shift_assignments (id, tenant_id, employee_id, shift_id, work_location_id, effective_from, weekdays) VALUES (?,?,?,?,?,?,?)`,
        [crypto.randomUUID(), u.tenantId, empId, b.shiftId, b.workLocationId, new Date().toISOString().slice(0, 10), "1,2,3,4,5"]
      );
    }
    return json({ id: empId }, 201);
  } catch (e) {
    return err("bad request");
  }
}
