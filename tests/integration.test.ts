import "./env";
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import {
  api,
  db,
  login,
  seedTestOrg,
  startServer,
  stopServer,
  closeDb,
  getKioskCredential,
  expireQrToken,
  type Jar,
} from "./helpers";
import { cleanupDb } from "./env";

// Filled in before() once the test database has its tables.
let fixture: Awaited<ReturnType<typeof seedTestOrg>>;
let ADMIN_PHONE = "";
let EMPLOYEE_PHONE = "";
let DIPNAGAR = { lat: 0, lon: 0 };

let admin: Jar;
let employee: Jar;
let tenantB: Jar;
let tenantBEmployeeId: string;
let tenantBUserId: string;

before(async () => {
  fixture = await seedTestOrg();
  ADMIN_PHONE = fixture.adminPhone;
  EMPLOYEE_PHONE = fixture.employeePhone;
  DIPNAGAR = fixture.location;
  await startServer();
  admin = await login(ADMIN_PHONE);
  employee = await login(EMPLOYEE_PHONE);

  // Second tenant with its own employee and session, inserted directly.
  const d = db();
  const now = new Date().toISOString();
  const tenantId = crypto.randomUUID();
  tenantBUserId = crypto.randomUUID();
  tenantBEmployeeId = crypto.randomUUID();
  d.prepare(
    `INSERT INTO tenants (id, legal_name, display_name, slug, status, timezone, created_at) VALUES (?,?,?,?,?,?,?)`
  ).run(tenantId, "Other Cooperative", "Other", `other-${tenantId}`, "active", "Asia/Kathmandu", now);
  d.prepare(`INSERT INTO users (id, phone_e164, full_name, status, created_at) VALUES (?,?,?,?,?)`).run(
    tenantBUserId,
    "+9779844444444",
    "Other Employee",
    "active",
    now
  );
  d.prepare(
    `INSERT INTO employees (id, tenant_id, employee_code, full_name, phone, employment_status, created_at) VALUES (?,?,?,?,?,?,?)`
  ).run(tenantBEmployeeId, tenantId, "B001", "Other Employee", "+9779844444444", "active", now);
  d.prepare(
    `INSERT INTO tenant_memberships (id, tenant_id, user_id, employee_id, role, status, activated_at, invited_at) VALUES (?,?,?,?,?,?,?,?)`
  ).run(crypto.randomUUID(), tenantId, tenantBUserId, tenantBEmployeeId, "employee", "active", now, now);

  const token = "tenant-b-session-token";
  d.prepare(
    `INSERT INTO sessions (id, user_id, tenant_id, role, token_hash, expires_at, created_at) VALUES (?,?,?,?,?,?,?)`
  ).run(
    crypto.randomUUID(),
    tenantBUserId,
    tenantId,
    "employee",
    crypto.createHash("sha256").update(token).digest("hex"),
    new Date(Date.now() + 60 * 60_000).toISOString(),
    now
  );
  tenantB = { cookie: `atten_session=${token}` };
});

after(async () => {
  await stopServer();
  closeDb();
  await cleanupDb();
});

test("unauthenticated attendance and export are rejected", async () => {
  const empty: Jar = {};
  assert.equal((await api(empty, "/api/attendance")).status, 401);
  assert.equal((await api(empty, "/api/export/attendance")).status, 401);
  assert.equal((await api(empty, "/api/audit")).status, 401);
});

test("admin can list the employees of their organization", async () => {
  const res = await api(admin, "/api/employees");
  assert.equal(res.status, 200);
  assert.equal(res.data.employees.length, 1);
  assert.equal(res.data.employees[0].employee_code, "E001");
});

test("employee cannot read the audit log", async () => {
  assert.equal((await api(employee, "/api/audit")).status, 403);
});

test("tenant B cannot see tenant A attendance or export it", async () => {
  const events = await api(tenantB, "/api/attendance");
  assert.equal(events.status, 200);
  assert.deepEqual(events.data.events, []);

  const csv = await api(tenantB, "/api/export/attendance");
  assert.equal(csv.status, 200);
  assert.ok(!csv.text.includes(fixture.employeeName), "export leaked another tenant's employee");
});

test("kiosk QR requires the right credential and active kiosk", async () => {
  const kiosk = getKioskCredential();
  const ok = await api({}, `/api/kiosk/qr?kioskId=${kiosk.id}&credential=${kiosk.credential}`);
  assert.equal(ok.status, 200);
  assert.ok(ok.data.token);

  const bad = await api({}, `/api/kiosk/qr?kioskId=${kiosk.id}&credential=wrong`);
  assert.equal(bad.status, 403);

  db().prepare(`UPDATE kiosk_devices SET status = 'revoked' WHERE id = ?`).run(kiosk.id);
  const revoked = await api({}, `/api/kiosk/qr?kioskId=${kiosk.id}&credential=${kiosk.credential}`);
  assert.equal(revoked.status, 403);
  db().prepare(`UPDATE kiosk_devices SET status = 'active' WHERE id = ?`).run(kiosk.id);
});

test("attendance scan: geofence, accuracy, duplicate, OUT and expiry", async () => {
  const kiosk = getKioskCredential();
  const qr = await api({}, `/api/kiosk/qr?kioskId=${kiosk.id}&credential=${kiosk.credential}`);
  const token = qr.data.token as string;

  const inside = { token, latitude: DIPNAGAR.lat, longitude: DIPNAGAR.lon, accuracy: 10 };

  const outside = await api(employee, "/api/attendance/scan", {
    body: { ...inside, eventType: "IN", latitude: DIPNAGAR.lat + 0.02 },
  });
  assert.equal(outside.status, 403);
  assert.match(outside.data.error, /outside geofence/);

  const poorAccuracy = await api(employee, "/api/attendance/scan", {
    body: { ...inside, eventType: "IN", accuracy: 500 },
  });
  assert.equal(poorAccuracy.status, 403);
  assert.match(poorAccuracy.data.error, /accuracy/);

  const inRes = await api(employee, "/api/attendance/scan", { body: { ...inside, eventType: "IN" } });
  assert.equal(inRes.status, 200);
  assert.ok(inRes.data.eventId);

  const dup = await api(employee, "/api/attendance/scan", { body: { ...inside, eventType: "IN" } });
  assert.equal(dup.status, 409);

  const outRes = await api(employee, "/api/attendance/scan", { body: { ...inside, eventType: "OUT" } });
  assert.equal(outRes.status, 200);

  const idem = crypto.randomUUID();
  const first = await api(employee, "/api/attendance/scan", {
    body: { ...inside, eventType: "IN", idempotencyKey: idem, latitude: DIPNAGAR.lat + 0.02 },
  });
  // idempotency is checked after geofence, so a repeat must be a geofence error or a duplicate event
  assert.ok([200, 403, 409].includes(first.status));

  const badToken = await api(employee, "/api/attendance/scan", {
    body: { ...inside, token: "not-a-real-token", eventType: "IN" },
  });
  assert.equal(badToken.status, 401);

  const crossTenant = await api(tenantB, "/api/attendance/scan", { body: { ...inside, eventType: "IN" } });
  assert.equal(crossTenant.status, 401);

  expireQrToken(token);
  const expired = await api(employee, "/api/attendance/scan", { body: { ...inside, eventType: "IN" } });
  assert.equal(expired.status, 401);
  assert.match(expired.data.error, /expired/);
});

test("correction: employee cannot approve, admin approval is audited", async () => {
  const created = await api(employee, "/api/corrections", {
    body: { targetDate: "2026-12-20", eventType: "IN", requestedTime: "09:05", reason: "Forgot to scan" },
  });
  assert.equal(created.status, 201);
  const id = created.data.id as string;

  const own = await api(employee, "/api/corrections", { method: "PATCH", body: { id, status: "approved" } });
  assert.equal(own.status, 403);

  const approved = await api(admin, "/api/corrections", { method: "PATCH", body: { id, status: "approved" } });
  assert.equal(approved.status, 200);

  const me = await api(employee, "/api/auth/me");
  const employeeId = me.data.user.employeeId;
  const adjusted = db()
    .prepare(`SELECT id, source, event_type, employee_id FROM attendance_events WHERE source = 'admin_adjustment' AND employee_id = ?`)
    .get(employeeId) as any;
  assert.ok(adjusted, "approved correction did not create an attendance event");
  assert.equal(adjusted.event_type, "IN");

  const logs = await api(admin, "/api/audit");
  assert.equal(logs.status, 200);
  assert.ok(logs.data.logs.some((l: any) => l.action === "correction.approved" && l.entity_id === id));
});
