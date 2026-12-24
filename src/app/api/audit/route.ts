import { getCurrentUser } from "@/lib/auth";
import { dbAll } from "@/lib/db";
import { ensureSeed, json, err } from "@/lib/api";

export async function GET() {
  await ensureSeed();
  const u = await getCurrentUser();
  if (!u?.tenantId) return err("unauthorized", 401);
  if (!["org_admin", "super_admin"].includes(u.role)) return err("forbidden", 403);
  const rows = await dbAll(`SELECT * FROM audit_logs WHERE tenant_id = ? ORDER BY created_at DESC LIMIT 200`, [u.tenantId]);
  return json({ logs: rows });
}
