import { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { dbGet, dbRun } from "@/lib/db";
import { ensureSeed, json, err } from "@/lib/api";
import { findChallenge } from "@/lib/qr";
import { haversineMeters } from "@/lib/geo";
import crypto from "node:crypto";

export async function POST(req: NextRequest) {
  await ensureSeed();
  const u = await getCurrentUser();
  if (!u?.tenantId || !u.employeeId) return err("unauthorized", 401);
  try {
    const b = await req.json();
    const token = String(b.token || "");
    const eventType = String(b.eventType || "").toUpperCase();
    if (!["IN", "OUT"].includes(eventType)) return err("invalid event type");
    const lat = Number(b.latitude);
    const lon = Number(b.longitude);
    const acc = Number(b.accuracy);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return err("invalid location");

    const ch = await findChallenge(token);
    if (!ch || ch.tenant_id !== u.tenantId) return err("invalid qr", 401);
    if (new Date(ch.expires_at) < new Date()) return err("qr expired", 401);
    if (ch.status !== "active") return err("qr used", 401);

    const loc = await dbGet<any>(`SELECT * FROM work_locations WHERE id = ? AND tenant_id = ?`, [ch.work_location_id, u.tenantId]);
    if (!loc || loc.status !== "active") return err("invalid location");

    const policy = await dbGet<any>(
      `SELECT * FROM attendance_policies WHERE tenant_id = ? AND (work_location_id = ? OR work_location_id IS NULL) ORDER BY work_location_id DESC LIMIT 1`,
      [u.tenantId, ch.work_location_id]
    );

    // geofence
    if (policy?.geofence_enforcement) {
      const dist = haversineMeters(lat, lon, loc.latitude, loc.longitude);
      if (dist > loc.geofence_radius_m) return err(`outside geofence (${Math.round(dist)}m)`, 403);
      if (acc > (policy.max_accuracy_m ?? loc.max_allowed_accuracy_m)) return err("location accuracy too low", 403);
    }

    // duplicate window
    const dupWindow = policy?.duplicate_window_minutes ?? 5;
    const recent = await dbGet<any>(
      `SELECT id FROM attendance_events WHERE tenant_id = ? AND employee_id = ? AND event_type = ? AND server_recorded_at > ?`,
      [u.tenantId, u.employeeId, eventType, new Date(Date.now() - dupWindow * 60 * 1000).toISOString()]
    );
    if (recent) return err("duplicate punch within window", 409);

    // idempotency
    const idem = b.idempotencyKey ? String(b.idempotencyKey) : null;
    if (idem) {
      const existing = await dbGet<any>(`SELECT id FROM attendance_events WHERE tenant_id = ? AND idempotency_key = ?`, [
        u.tenantId,
        idem,
      ]);
      if (existing) return json({ ok: true, duplicate: true, eventId: existing.id });
    }

    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    await dbRun(
      `INSERT INTO attendance_events (id, tenant_id, employee_id, work_location_id, event_type, server_recorded_at, qr_challenge_id, latitude, longitude, location_accuracy_m, validation_status, idempotency_key, source, risk_flags, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [id, u.tenantId, u.employeeId, ch.work_location_id, eventType, now, ch.id, lat, lon, acc, "valid", idem, "employee_web", JSON.stringify({}), now]
    );

    return json({ ok: true, eventId: id, recordedAt: now, eventType });
  } catch (e) {
    return err("bad request");
  }
}
