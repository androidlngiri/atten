import { getCurrentUser } from "@/lib/auth";
import { dbAll, dbGet } from "@/lib/db";
import { ensureSeed, json, err } from "@/lib/api";

export async function GET() {
  await ensureSeed();
  const u = await getCurrentUser();
  if (!u?.tenantId) return err("unauthorized", 401);
  const today = new Date().toISOString().slice(0, 10);
  const totalEmp = (await dbGet<{ c: number }>(`SELECT COUNT(*) c FROM employees WHERE tenant_id = ? AND employment_status='active'`, [u.tenantId]))?.c ?? 0;
  const todayEvents = await dbAll<any>(`SELECT event_type, COUNT(*) c FROM attendance_events WHERE tenant_id = ? AND server_recorded_at >= ? GROUP BY event_type`, [
    u.tenantId,
    today,
  ]);
  const inCount = todayEvents.find((r: any) => r.event_type === "IN")?.c ?? 0;
  const outCount = todayEvents.find((r: any) => r.event_type === "OUT")?.c ?? 0;
  const pendingCorr =
    (await dbGet<{ c: number }>(`SELECT COUNT(*) c FROM attendance_adjustment_requests WHERE tenant_id = ? AND status='pending'`, [u.tenantId]))?.c ?? 0;
  return json({ totalEmployees: totalEmp, todayIn: inCount, todayOut: outCount, pendingCorrections: pendingCorr });
}
