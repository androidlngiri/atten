import { getSession } from "./session";
import { dbGet } from "./db";

export type CurrentUser = {
  userId: string;
  tenantId: string | null;
  role: string;
  phone?: string;
  fullName?: string;
  employeeId?: string | null;
};

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const s = await getSession();
  if (!s) return null;
  // A suspended tenant locks out everyone inside it, except the platform owner,
  // who must still be able to reactivate it.
  if (s.tenantId && s.role !== "super_admin") {
    const t = await dbGet<{ status: string }>(`SELECT status FROM tenants WHERE id = ?`, [s.tenantId]);
    if (!t || t.status !== "active") return null;
  }
  const u = await dbGet<{ phone_e164: string; full_name: string | null }>(
    `SELECT phone_e164, full_name FROM users WHERE id = ?`,
    [s.userId]
  );
  let employeeId: string | null = null;
  if (s.tenantId) {
    const m = await dbGet<{ employee_id: string | null }>(
      `SELECT employee_id FROM tenant_memberships WHERE user_id = ? AND tenant_id = ?`,
      [s.userId, s.tenantId]
    );
    employeeId = m?.employee_id ?? null;
  }
  return { userId: s.userId, tenantId: s.tenantId, role: s.role, phone: u?.phone_e164, fullName: u?.full_name ?? undefined, employeeId };
}

export function isSuperAdminRole(role: string): boolean {
  return role === "super_admin";
}

/** Returns the user only when the session is a platform owner. */
export async function getSuperAdmin(): Promise<CurrentUser | null> {
  const u = await getCurrentUser();
  if (!u || !isSuperAdminRole(u.role)) return null;
  return u;
}

export function isAdminRole(role: string): boolean {
  return role === "org_admin" || role === "super_admin" || role === "hr_manager" || role === "branch_manager";
}