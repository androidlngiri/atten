import { dbGet, dbRun, nowIso } from "./db";
import crypto from "node:crypto";

/**
 * Platform owner. Has no tenant membership, so the flag sits on the user row.
 * Runs on every start so an existing database gets one too.
 */
export async function ensureSuperAdmin(phone?: string): Promise<string> {
  const target = (phone || process.env.SUPER_ADMIN_PHONE || "+9779800000001").trim();
  const row = await dbGet<{ id: string }>(`SELECT id FROM users WHERE phone_e164 = ?`, [target]);
  if (row) {
    await dbRun(`UPDATE users SET is_super_admin = 1 WHERE id = ?`, [row.id]);
    return target;
  }
  await dbRun(`INSERT INTO users (id, phone_e164, full_name, status, created_at, is_super_admin) VALUES (?,?,?,?,?,?)`, [
    crypto.randomUUID(),
    target,
    "Platform Owner",
    "active",
    nowIso(),
    1,
  ]);
  console.log("[SEED] Super admin created. Phone", target);
  return target;
}

export async function seedIfEmpty(): Promise<void> {
  const count = await dbGet<{ c: number }>(`SELECT COUNT(*) as c FROM tenants`);
  if ((count?.c ?? 0) > 0) return;

  const tenantId = crypto.randomUUID();
  await dbRun(
    `INSERT INTO tenants (id, legal_name, display_name, slug, status, timezone, created_at) VALUES (?,?,?,?,?,?,?)`,
    [tenantId, "Laltin Multipurpose Cooperative", "Laltin", "laltin", "active", "Asia/Kathmandu", nowIso()]
  );

  // branches
  const branchDip = crypto.randomUUID();
  const branchMur = crypto.randomUUID();
  const branchShop = crypto.randomUUID();
  await dbRun(`INSERT INTO branches (id, tenant_id, name, code, address, status, created_at) VALUES (?,?,?,?,?,?,?)`, [
    branchDip, tenantId, "Dipnagar Service Center", "DIP", "Dipnagar", "active", nowIso(),
  ]);
  await dbRun(`INSERT INTO branches (id, tenant_id, name, code, address, status, created_at) VALUES (?,?,?,?,?,?,?)`, [
    branchMur, tenantId, "Murgiya Service Center", "MUR", "Murgiya", "active", nowIso(),
  ]);
  await dbRun(`INSERT INTO branches (id, tenant_id, name, code, address, status, created_at) VALUES (?,?,?,?,?,?,?)`, [
    branchShop, tenantId, "Cooperative Shop", "SHOP", "Shop", "active", nowIso(),
  ]);

  // departments
  const depOps = crypto.randomUUID();
  const depSales = crypto.randomUUID();
  await dbRun(`INSERT INTO departments (id, tenant_id, name, code, created_at) VALUES (?,?,?,?,?)`, [depOps, tenantId, "Operations", "OPS", nowIso()]);
  await dbRun(`INSERT INTO departments (id, tenant_id, name, code, created_at) VALUES (?,?,?,?,?)`, [depSales, tenantId, "Sales", "SALES", nowIso()]);

  // work locations (approx coords for Nepal; pilot will measure)
  const locDip = crypto.randomUUID();
  const locMur = crypto.randomUUID();
  const locShop = crypto.randomUUID();
  await dbRun(
    `INSERT INTO work_locations (id, tenant_id, branch_id, name, type, latitude, longitude, geofence_radius_m, max_allowed_accuracy_m, status, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
    [locDip, tenantId, branchDip, "Dipnagar Office", "office", 27.7172, 85.324, 100, 50, "active", nowIso()]
  );
  await dbRun(
    `INSERT INTO work_locations (id, tenant_id, branch_id, name, type, latitude, longitude, geofence_radius_m, max_allowed_accuracy_m, status, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
    [locMur, tenantId, branchMur, "Murgiya Office", "office", 27.68, 85.35, 100, 50, "active", nowIso()]
  );
  await dbRun(
    `INSERT INTO work_locations (id, tenant_id, branch_id, name, type, latitude, longitude, geofence_radius_m, max_allowed_accuracy_m, status, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
    [locShop, tenantId, branchShop, "Cooperative Shop", "shop", 27.7, 85.33, 80, 50, "active", nowIso()]
  );

  // shifts
  const shiftOffice = crypto.randomUUID();
  const shiftShop = crypto.randomUUID();
  await dbRun(
    `INSERT INTO shifts (id, tenant_id, name, start_time, end_time, grace_minutes, late_after_minutes, early_departure_minutes, overnight, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)`,
    [shiftOffice, tenantId, "Office 10-6", "10:00", "18:00", 10, 15, 15, 0, nowIso()]
  );
  await dbRun(
    `INSERT INTO shifts (id, tenant_id, name, start_time, end_time, grace_minutes, late_after_minutes, early_departure_minutes, overnight, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)`,
    [shiftShop, tenantId, "Shop 9-7", "09:00", "19:00", 10, 15, 15, 0, nowIso()]
  );

  // policies
  await dbRun(
    `INSERT INTO attendance_policies (id, tenant_id, work_location_id, qr_ttl_seconds, geofence_enforcement, max_accuracy_m, duplicate_window_minutes, active, created_at) VALUES (?,?,?,?,?,?,?,?,?)`,
    [crypto.randomUUID(), tenantId, null, 30, 1, 50, 5, 1, nowIso()]
  );

  // admin user
  const adminUserId = crypto.randomUUID();
  await dbRun(`INSERT INTO users (id, phone_e164, full_name, status, created_at) VALUES (?,?,?,?,?)`, [
    adminUserId, "+9779800000000", "Demo Admin", "active", nowIso(),
  ]);
  await dbRun(
    `INSERT INTO tenant_memberships (id, tenant_id, user_id, role, status, activated_at, invited_at) VALUES (?,?,?,?,?,?,?)`,
    [crypto.randomUUID(), tenantId, adminUserId, "org_admin", "active", nowIso(), nowIso()]
  );

  // employees
  const employees = [
    { code: "E001", name: "Ram Bahadur", phone: "+9779811111111", branch: branchDip, dept: depOps, loc: locDip, shift: shiftOffice },
    { code: "E002", name: "Sita Devi", phone: "+9779822222222", branch: branchMur, dept: depOps, loc: locMur, shift: shiftOffice },
    { code: "E003", name: "Hari Prasad", phone: "+9779833333333", branch: branchShop, dept: depSales, loc: locShop, shift: shiftShop },
  ];
  for (const e of employees) {
    const empId = crypto.randomUUID();
    await dbRun(
      `INSERT INTO employees (id, tenant_id, employee_code, full_name, phone, branch_id, department_id, designation, employment_status, joined_on, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
      [empId, tenantId, e.code, e.name, e.phone, e.branch, e.dept, "Staff", "active", "2026-01-01", nowIso()]
    );
    await dbRun(
      `INSERT INTO employee_shift_assignments (id, tenant_id, employee_id, shift_id, work_location_id, effective_from, weekdays) VALUES (?,?,?,?,?,?,?)`,
      [crypto.randomUUID(), tenantId, empId, e.shift, e.loc, "2026-01-01", "1,2,3,4,5"]
    );
    // create user + membership for employee (phone login)
    const uid = crypto.randomUUID();
    await dbRun(`INSERT INTO users (id, phone_e164, full_name, status, created_at) VALUES (?,?,?,?,?)`, [
      uid, e.phone, e.name, "active", nowIso(),
    ]);
    await dbRun(`UPDATE employees SET user_id = ? WHERE id = ?`, [uid, empId]);
    await dbRun(
      `INSERT INTO tenant_memberships (id, tenant_id, user_id, employee_id, role, status, activated_at, invited_at) VALUES (?,?,?,?,?,?,?,?)`,
      [crypto.randomUUID(), tenantId, uid, empId, "employee", "active", nowIso(), nowIso()]
    );
  }

  // kiosk device for dipnagar
  const kioskCred = crypto.randomBytes(24).toString("base64url");
  const kioskId = crypto.randomUUID();
  await dbRun(
    `INSERT INTO kiosk_devices (id, tenant_id, work_location_id, device_name, credential_hash, credential_plain, status, created_at) VALUES (?,?,?,?,?,?,?,?)`,
    [kioskId, tenantId, locDip, "Dipnagar Display", crypto.createHash("sha256").update(kioskCred).digest("hex"), kioskCred, "active", nowIso()]
  );
  console.log("[SEED] Laltin tenant created. Admin phone +9779800000000. Kiosk credential (Dipnagar):", kioskCred);
}
