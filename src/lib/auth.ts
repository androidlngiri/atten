import { getSession } from "./session";
import { getDb } from "./db";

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
  const db = getDb();
  // A suspended tenant locks out everyone inside it, except the platform owner,
  // who must still be able to reactivate it.
  if (s.tenantId && s.role !== "super_admin") {
    const t = db.prepare(`SELECT status FROM tenants WHERE id = ?`).get(s.tenantId) as { status: string } | undefined;
    if (!t || t.status !== "active") return null;
  }
  const u = db.prepare(`SELECT phone_e164, full_name FROM users WHERE id = ?`).get(s.userId) as { phone_e164: string; full_name: string | null } | undefined;
  let employeeId: string | null = null;
  if (s.tenantId) {
    const m = db.prepare(`SELECT employee_id FROM tenant_memberships WHERE user_id = ? AND tenant_id = ?`).get(s.userId, s.tenantId) as { employee_id: string | null } | undefined;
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