import { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { dbAll, dbGet, dbRun } from "@/lib/db";
import { ensureSeed, json, err } from "@/lib/api";
import crypto from "node:crypto";
import { audit } from "@/lib/audit";

export async function GET() {
  await ensureSeed();
  const u = await getCurrentUser();
  if (!u?.tenantId) return err("unauthorized", 401);
  let rows;
  if (u.role === "employee") {
    rows = await dbAll(`SELECT * FROM attendance_adjustment_requests WHERE tenant_id = ? AND employee_id = ? ORDER BY created_at DESC`, [
      u.tenantId, u.employeeId,
    ]);
  } else {
    rows = await dbAll(
      `SELECT r.*, e.full_name, e.employee_code FROM attendance_adjustment_requests r JOIN employees e ON e.id = r.employee_id WHERE r.tenant_id = ? ORDER BY r.created_at DESC`,
      [u.tenantId]
    );
  }
  return json({ requests: rows });
}

export async function POST(req: NextRequest) {
  await ensureSeed();
  const u = await getCurrentUser();
  if (!u?.tenantId || !u.employeeId) return err("unauthorized", 401);
  const b = await req.json();
  const id = crypto.randomUUID();
  await dbRun(
    `INSERT INTO attendance_adjustment_requests (id, tenant_id, employee_id, target_date, requested_event_type, requested_time, reason, status, created_at) VALUES (?,?,?,?,?,?,?,?,?)`,
    [id, u.tenantId, u.employeeId, b.targetDate, b.eventType, b.requestedTime, b.reason, "pending", new Date().toISOString()]
  );
  await audit({ tenantId: u.tenantId, actorUserId: u.userId, action: "correction.request", entityType: "correction", entityId: id, after: b });
  return json({ id }, 201);
}

export async function PATCH(req: NextRequest) {
  await ensureSeed();
  const u = await getCurrentUser();
  if (!u?.tenantId) return err("unauthorized", 401);
  if (!["org_admin", "super_admin", "hr_manager", "branch_manager"].includes(u.role)) return err("forbidden", 403);
  const b = await req.json();
  const r = await dbGet<any>(`SELECT * FROM attendance_adjustment_requests WHERE id = ? AND tenant_id = ?`, [b.id, u.tenantId]);
  if (!r) return err("not found", 404);
  if (b.status === "approved") {
    // create adjustment + event
    const adjId = crypto.randomUUID();
    await dbRun(
      `INSERT INTO attendance_adjustments (id, tenant_id, employee_id, original_event_id, adjusted_event_data, reason, approved_by, created_at) VALUES (?,?,?,?,?,?,?,?)`,
      [
        adjId,
        u.tenantId,
        r.employee_id,
        null,
        JSON.stringify({ eventType: r.requested_event_type, time: r.requested_time, date: r.target_date }),
        r.reason,
        u.userId,
        new Date().toISOString(),
      ]
    );
    // create attendance event at requested time
    const evId = crypto.randomUUID();
    const ts = `${r.target_date}T${r.requested_time}:00+05:45`;
    await dbRun(
      `INSERT INTO attendance_events (id, tenant_id, employee_id, work_location_id, event_type, server_recorded_at, validation_status, source, risk_flags, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)`,
      [
        evId,
        u.tenantId,
        r.employee_id,
        null,
        r.requested_event_type,
        new Date(ts).toISOString(),
        "adjusted",
        "admin_adjustment",
        JSON.stringify({ adjustmentId: adjId }),
        new Date().toISOString(),
      ]
    );
  }
  await dbRun(`UPDATE attendance_adjustment_requests SET status = ?, reviewed_by = ?, reviewed_at = ?, review_note = ? WHERE id = ?`, [
    b.status,
    u.userId,
    new Date().toISOString(),
    b.note ?? null,
    b.id,
  ]);
  await audit({ tenantId: u.tenantId, actorUserId: u.userId, action: `correction.${b.status}`, entityType: "correction", entityId: b.id });
  return json({ ok: true });
}
