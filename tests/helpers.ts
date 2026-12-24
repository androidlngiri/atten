import { spawn, type ChildProcess } from "node:child_process";
import { DatabaseSync } from "node:sqlite";
import crypto from "node:crypto";
import path from "node:path";
import { TEST_DB_PATH } from "./env";
import { dbReady } from "../src/lib/db";

const PORT = Number(process.env.ATTEN_TEST_PORT || 3517);
export const BASE = `http://127.0.0.1:${PORT}`;

let server: ChildProcess | null = null;
let serverLog = "";

let dbInstance: DatabaseSync | null = null;

export function db(): DatabaseSync {
  if (!dbInstance) dbInstance = new DatabaseSync(TEST_DB_PATH);
  return dbInstance;
}

export function closeDb(): void {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}

export async function startServer(): Promise<void> {
  if (server) return;
  const nextBin = path.join(process.cwd(), "node_modules", "next", "dist", "bin", "next");
  server = spawn(process.execPath, [nextBin, "start", "-p", String(PORT)], {
    cwd: process.cwd(),
    env: { ...process.env, NODE_ENV: "production" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  server.stdout?.on("data", (c) => (serverLog += String(c)));
  server.stderr?.on("data", (c) => (serverLog += String(c)));

  const deadline = Date.now() + 90_000;
  while (Date.now() < deadline) {
    if (server.exitCode !== null) {
      throw new Error(`next start exited early (code ${server.exitCode}):\n${serverLog.slice(-4000)}`);
    }
    try {
      const res = await fetch(`${BASE}/api/auth/me`);
      if (res.status < 500) return;
    } catch {
      // server not listening yet
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`next start did not become ready in time:\n${serverLog.slice(-4000)}`);
}

export function serverLogText(): string {
  return serverLog;
}

export async function stopServer(): Promise<void> {
  if (!server) return;
  const proc = server;
  server = null;
  const exited = new Promise<void>((resolve) => proc.once("exit", () => resolve()));
  proc.kill();
  const timer = setTimeout(() => proc.kill("SIGKILL"), 5000);
  await exited;
  clearTimeout(timer);
  // Give the OS a moment to release the SQLite file handle.
  await new Promise((r) => setTimeout(r, 300));
}

export type Jar = { cookie?: string };

export type ApiResponse = {
  status: number;
  data: any;
  text: string;
  headers: Headers;
};

export async function api(
  jar: Jar,
  route: string,
  init: { method?: string; body?: unknown } = {}
): Promise<ApiResponse> {
  const headers: Record<string, string> = {};
  if (init.body !== undefined) headers["Content-Type"] = "application/json";
  if (jar.cookie) headers["Cookie"] = jar.cookie;

  const res = await fetch(BASE + route, {
    method: init.method ?? (init.body !== undefined ? "POST" : "GET"),
    headers,
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });

  const setCookie = res.headers.get("set-cookie");
  if (setCookie) {
    const match = setCookie.match(/atten_session=([^;]+)/);
    if (match) jar.cookie = `atten_session=${match[1]}`;
  }

  const text = await res.text();
  let data: any = text;
  try {
    data = JSON.parse(text);
  } catch {
    // not JSON (for example CSV export)
  }
  return { status: res.status, data, text, headers: res.headers };
}

/** Insert a known OTP code, then log in through the real verify route. */
export async function login(phone: string, code = "123456"): Promise<Jar> {
  const hash = crypto.createHash("sha256").update(code).digest("hex");
  const now = new Date().toISOString();
  db()
    .prepare(`UPDATE otp_challenges SET consumed_at = ? WHERE phone_e164 = ? AND consumed_at IS NULL`)
    .run(now, phone);
  db()
    .prepare(
      `INSERT INTO otp_challenges (id, phone_e164, purpose, code_hash, expires_at, attempts, created_at)
       VALUES (?,?,?,?,?,?,?)`
    )
    .run(crypto.randomUUID(), phone, "login", hash, new Date(Date.now() + 5 * 60_000).toISOString(), 0, now);

  const jar: Jar = {};
  const res = await api(jar, "/api/auth/otp/verify", { body: { phone, code } });
  if (res.status !== 200) throw new Error(`login failed for ${phone}: ${res.status} ${res.text}`);
  return jar;
}

/**
 * Test fixture. The app itself seeds nothing, so every test that needs an
 * organization creates one here, straight in the test SQLite file.
 */
export async function seedTestOrg(): Promise<{
  tenantId: string;
  adminPhone: string;
  employeePhone: string;
  employeeName: string;
  location: { lat: number; lon: number };
}> {
  await dbReady();
  const d = db();
  const now = new Date().toISOString();
  const tenantId = crypto.randomUUID();
  const userId = crypto.randomUUID();
  const employeeUserId = crypto.randomUUID();
  const employeeId = crypto.randomUUID();
  const locationId = crypto.randomUUID();
  const shiftId = crypto.randomUUID();
  const kioskId = crypto.randomUUID();
  const credential = crypto.randomBytes(24).toString("base64url");
  const location = { lat: 27.7172, lon: 85.324 };

  d.prepare(`INSERT INTO tenants (id, legal_name, display_name, slug, status, timezone, created_at) VALUES (?,?,?,?,?,?,?)`).run(
    tenantId, "Test Cooperative", "Test", `test-${tenantId}`, "active", "Asia/Kathmandu", now
  );
  d.prepare(
    `INSERT INTO work_locations (id, tenant_id, branch_id, name, type, latitude, longitude, geofence_radius_m, max_allowed_accuracy_m, status, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)`
  ).run(locationId, tenantId, null, "Test Office", "office", location.lat, location.lon, 100, 50, "active", now);
  d.prepare(
    `INSERT INTO shifts (id, tenant_id, name, start_time, end_time, grace_minutes, late_after_minutes, early_departure_minutes, overnight, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)`
  ).run(shiftId, tenantId, "Office 10-6", "10:00", "18:00", 10, 15, 15, 0, now);
  d.prepare(
    `INSERT INTO attendance_policies (id, tenant_id, work_location_id, qr_ttl_seconds, geofence_enforcement, max_accuracy_m, duplicate_window_minutes, active, created_at) VALUES (?,?,?,?,?,?,?,?,?)`
  ).run(crypto.randomUUID(), tenantId, null, 30, 1, 50, 5, 1, now);

  d.prepare(`INSERT INTO users (id, phone_e164, full_name, status, created_at) VALUES (?,?,?,?,?)`).run(
    userId, "+9779800000000", "Test Admin", "active", now
  );
  d.prepare(
    `INSERT INTO tenant_memberships (id, tenant_id, user_id, role, status, activated_at, invited_at) VALUES (?,?,?,?,?,?,?)`
  ).run(crypto.randomUUID(), tenantId, userId, "org_admin", "active", now, now);

  d.prepare(`INSERT INTO users (id, phone_e164, full_name, status, created_at) VALUES (?,?,?,?,?)`).run(
    employeeUserId, "+9779811111111", "Test Employee", "active", now
  );
  d.prepare(
    `INSERT INTO employees (id, tenant_id, employee_code, user_id, full_name, phone, employment_status, created_at) VALUES (?,?,?,?,?,?,?,?)`
  ).run(employeeId, tenantId, "E001", employeeUserId, "Test Employee", "+9779811111111", "active", now);
  d.prepare(
    `INSERT INTO tenant_memberships (id, tenant_id, user_id, employee_id, role, status, activated_at, invited_at) VALUES (?,?,?,?,?,?,?,?)`
  ).run(crypto.randomUUID(), tenantId, employeeUserId, employeeId, "employee", "active", now, now);
  d.prepare(
    `INSERT INTO employee_shift_assignments (id, tenant_id, employee_id, shift_id, work_location_id, effective_from, weekdays) VALUES (?,?,?,?,?,?,?)`
  ).run(crypto.randomUUID(), tenantId, employeeId, shiftId, locationId, "2026-01-01", "1,2,3,4,5");

  d.prepare(
    `INSERT INTO kiosk_devices (id, tenant_id, work_location_id, device_name, credential_hash, credential_plain, status, created_at) VALUES (?,?,?,?,?,?,?,?)`
  ).run(kioskId, tenantId, locationId, "Test Display", crypto.createHash("sha256").update(credential).digest("hex"), credential, "active", now);

  return { tenantId, adminPhone: "+9779800000000", employeePhone: "+9779811111111", employeeName: "Test Employee", location };
}

export function getKioskCredential(): { id: string; credential: string; workLocationId: string } {
  const row = db()
    .prepare(`SELECT id, credential_plain, work_location_id FROM kiosk_devices WHERE status = 'active' LIMIT 1`)
    .get() as { id: string; credential_plain: string; work_location_id: string };
  return { id: row.id, credential: row.credential_plain, workLocationId: row.work_location_id };
}

export function activeQrToken(token: string): boolean {
  const hash = crypto.createHash("sha256").update(token).digest("hex");
  return Boolean(db().prepare(`SELECT id FROM qr_challenges WHERE token_hash = ?`).get(hash));
}

export function expireQrToken(token: string): void {
  const hash = crypto.createHash("sha256").update(token).digest("hex");
  db()
    .prepare(`UPDATE qr_challenges SET expires_at = ? WHERE token_hash = ?`)
    .run(new Date(Date.now() - 60_000).toISOString(), hash);
}
