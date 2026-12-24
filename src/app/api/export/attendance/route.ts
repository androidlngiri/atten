import { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { dbAll } from "@/lib/db";
import { ensureSeed, err } from "@/lib/api";

export async function GET(req: NextRequest) {
  await ensureSeed();
  const u = await getCurrentUser();
  if (!u?.tenantId) return err("unauthorized", 401);
  const url = new URL(req.url);
  const from = url.searchParams.get("from") || "2000-01-01";
  const to = url.searchParams.get("to") || "2100-01-01";
  const rows = await dbAll<any>(
    `SELECT e.employee_code, e.full_name, ae.event_type, ae.server_recorded_at, ae.validation_status, wl.name as location_name
    FROM attendance_events ae
    JOIN employees e ON e.id = ae.employee_id
    LEFT JOIN work_locations wl ON wl.id = ae.work_location_id
    WHERE ae.tenant_id = ? AND ae.server_recorded_at >= ? AND ae.server_recorded_at <= ?
    ORDER BY ae.server_recorded_at ASC`,
    [u.tenantId, from, to + "T23:59:59Z"]
  );
  const header = "employee_code,full_name,event_type,server_recorded_at,validation_status,location\n";
  const body = rows
    .map((r) => `${r.employee_code},"${r.full_name}",${r.event_type},${r.server_recorded_at},${r.validation_status},"${r.location_name ?? ""}"`)
    .join("\n");
  return new Response(header + body, {
    headers: { "Content-Type": "text/csv", "Content-Disposition": "attachment; filename=attendance.csv" },
  });
}
