import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { ensureSeed, json, err } from "@/lib/api";

export async function GET() {
  ensureSeed();
  const u = await getCurrentUser();
  if (!u?.tenantId) return err("unauthorized", 401);
  const db = getDb();
  const today = new Date().toISOString().slice(0, 10);
  const totalEmp = (db.prepare(`SELECT COUNT(*) c FROM employees WHERE tenant_id = ? AND employment_status='active'`).get(u.tenantId) as any).c;
  const todayEvents = db.prepare(`SELECT event_type, COUNT(*) c FROM attendance_events WHERE tenant_id = ? AND server_recorded_at >= ? GROUP BY event_type`).all(u.tenantId, today) as any[];
  const inCount = todayEvents.find((r: any) => r.event_type === "IN")?.c ?? 0;
  const outCount = todayEvents.find((r: any) => r.event_type === "OUT")?.c ?? 0;
  const pendingCorr = (db.prepare(`SELECT COUNT(*) c FROM attendance_adjustment_requests WHERE tenant_id = ? AND status='pending'`).get(u.tenantId) as any).c;
  return json({ totalEmployees: totalEmp, todayIn: inCount, todayOut: outCount, pendingCorrections: pendingCorr });
}