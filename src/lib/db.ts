import fs from "node:fs";
import path from "node:path";

/**
 * One small async data layer with two drivers:
 * - Postgres when DATABASE_URL is set (production, tests of the real thing).
 * - Local SQLite file otherwise (developer machines, automated tests).
 *
 * Callers only use dbAll / dbGet / dbRun / dbExec, so both drivers behave the same.
 */

// ATTEN_FORCE_SQLITE keeps the automated tests on a local file.
const CONNECTION_STRING = process.env.ATTEN_FORCE_SQLITE === "1" ? "" : (process.env.DATABASE_URL || "").trim();
export const usesPostgres = CONNECTION_STRING.length > 0;

const DB_PATH = process.env.ATTEN_DB_PATH || path.join(process.cwd(), "data", "atten.db");

type Row = Record<string, unknown>;

let ready: Promise<void> | null = null;
let sqlite: import("node:sqlite").DatabaseSync | null = null;
let pool: import("pg").Pool | null = null;

/* ------------------------------------------------------------------ schema */

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS tenants (
    id TEXT PRIMARY KEY,
    legal_name TEXT NOT NULL,
    display_name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    status TEXT NOT NULL DEFAULT 'active',
    timezone TEXT NOT NULL DEFAULT 'Asia/Kathmandu',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    phone_e164 TEXT NOT NULL UNIQUE,
    email TEXT,
    full_name TEXT,
    status TEXT NOT NULL DEFAULT 'active',
    created_at TEXT NOT NULL,
    is_super_admin INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS tenant_memberships (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    employee_id TEXT,
    role TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'active',
    invited_at TEXT,
    activated_at TEXT,
    FOREIGN KEY (tenant_id) REFERENCES tenants(id),
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS branches (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    name TEXT NOT NULL,
    code TEXT NOT NULL,
    address TEXT,
    status TEXT NOT NULL DEFAULT 'active',
    created_at TEXT NOT NULL,
    UNIQUE (tenant_id, code),
    FOREIGN KEY (tenant_id) REFERENCES tenants(id)
  );

  CREATE TABLE IF NOT EXISTS departments (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    name TEXT NOT NULL,
    code TEXT NOT NULL,
    created_at TEXT NOT NULL,
    UNIQUE (tenant_id, code),
    FOREIGN KEY (tenant_id) REFERENCES tenants(id)
  );

  CREATE TABLE IF NOT EXISTS work_locations (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    branch_id TEXT,
    name TEXT NOT NULL,
    type TEXT NOT NULL DEFAULT 'office',
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    geofence_radius_m INTEGER NOT NULL DEFAULT 100,
    max_allowed_accuracy_m INTEGER NOT NULL DEFAULT 50,
    status TEXT NOT NULL DEFAULT 'active',
    created_at TEXT NOT NULL,
    FOREIGN KEY (tenant_id) REFERENCES tenants(id),
    FOREIGN KEY (branch_id) REFERENCES branches(id)
  );

  CREATE TABLE IF NOT EXISTS employees (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    employee_code TEXT NOT NULL,
    user_id TEXT,
    full_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    branch_id TEXT,
    department_id TEXT,
    designation TEXT,
    employment_status TEXT NOT NULL DEFAULT 'active',
    joined_on TEXT,
    created_at TEXT NOT NULL,
    UNIQUE (tenant_id, employee_code),
    FOREIGN KEY (tenant_id) REFERENCES tenants(id),
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS shifts (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    name TEXT NOT NULL,
    start_time TEXT NOT NULL,
    end_time TEXT NOT NULL,
    grace_minutes INTEGER NOT NULL DEFAULT 10,
    late_after_minutes INTEGER NOT NULL DEFAULT 15,
    early_departure_minutes INTEGER NOT NULL DEFAULT 15,
    overnight INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    FOREIGN KEY (tenant_id) REFERENCES tenants(id)
  );

  CREATE TABLE IF NOT EXISTS employee_shift_assignments (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    employee_id TEXT NOT NULL,
    shift_id TEXT NOT NULL,
    work_location_id TEXT NOT NULL,
    effective_from TEXT NOT NULL,
    effective_to TEXT,
    weekdays TEXT NOT NULL DEFAULT '1,2,3,4,5',
    FOREIGN KEY (tenant_id) REFERENCES tenants(id),
    FOREIGN KEY (employee_id) REFERENCES employees(id),
    FOREIGN KEY (shift_id) REFERENCES shifts(id),
    FOREIGN KEY (work_location_id) REFERENCES work_locations(id)
  );

  CREATE TABLE IF NOT EXISTS attendance_policies (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    work_location_id TEXT,
    qr_ttl_seconds INTEGER NOT NULL DEFAULT 30,
    geofence_enforcement INTEGER NOT NULL DEFAULT 1,
    max_accuracy_m INTEGER NOT NULL DEFAULT 50,
    duplicate_window_minutes INTEGER NOT NULL DEFAULT 5,
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL,
    FOREIGN KEY (tenant_id) REFERENCES tenants(id)
  );

  CREATE TABLE IF NOT EXISTS kiosk_devices (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    work_location_id TEXT NOT NULL,
    device_name TEXT NOT NULL,
    credential_hash TEXT NOT NULL,
    credential_plain TEXT,
    status TEXT NOT NULL DEFAULT 'active',
    last_seen_at TEXT,
    created_at TEXT NOT NULL,
    FOREIGN KEY (tenant_id) REFERENCES tenants(id),
    FOREIGN KEY (work_location_id) REFERENCES work_locations(id)
  );

  CREATE TABLE IF NOT EXISTS qr_challenges (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    work_location_id TEXT NOT NULL,
    kiosk_device_id TEXT NOT NULL,
    token_hash TEXT NOT NULL,
    issued_at TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    consumed_at TEXT,
    status TEXT NOT NULL DEFAULT 'active',
    FOREIGN KEY (tenant_id) REFERENCES tenants(id)
  );

  CREATE TABLE IF NOT EXISTS attendance_events (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    employee_id TEXT NOT NULL,
    work_location_id TEXT,
    event_type TEXT NOT NULL,
    server_recorded_at TEXT NOT NULL,
    qr_challenge_id TEXT,
    latitude REAL,
    longitude REAL,
    location_accuracy_m REAL,
    validation_status TEXT NOT NULL DEFAULT 'valid',
    idempotency_key TEXT,
    source TEXT NOT NULL DEFAULT 'employee_web',
    risk_flags TEXT,
    created_at TEXT NOT NULL,
    FOREIGN KEY (tenant_id) REFERENCES tenants(id),
    FOREIGN KEY (employee_id) REFERENCES employees(id)
  );

  CREATE TABLE IF NOT EXISTS attendance_adjustment_requests (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    employee_id TEXT NOT NULL,
    target_date TEXT NOT NULL,
    requested_event_type TEXT NOT NULL,
    requested_time TEXT NOT NULL,
    reason TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    reviewed_by TEXT,
    reviewed_at TEXT,
    review_note TEXT,
    created_at TEXT NOT NULL,
    FOREIGN KEY (tenant_id) REFERENCES tenants(id),
    FOREIGN KEY (employee_id) REFERENCES employees(id)
  );

  CREATE TABLE IF NOT EXISTS attendance_adjustments (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    employee_id TEXT NOT NULL,
    original_event_id TEXT,
    adjusted_event_data TEXT NOT NULL,
    reason TEXT NOT NULL,
    approved_by TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (tenant_id) REFERENCES tenants(id)
  );

  CREATE TABLE IF NOT EXISTS invitations (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    employee_id TEXT NOT NULL,
    token_hash TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    used_at TEXT,
    status TEXT NOT NULL DEFAULT 'pending',
    created_at TEXT NOT NULL,
    FOREIGN KEY (tenant_id) REFERENCES tenants(id),
    FOREIGN KEY (employee_id) REFERENCES employees(id)
  );

  CREATE TABLE IF NOT EXISTS otp_challenges (
    id TEXT PRIMARY KEY,
    phone_e164 TEXT NOT NULL,
    purpose TEXT NOT NULL,
    code_hash TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    consumed_at TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    tenant_id TEXT,
    role TEXT NOT NULL,
    token_hash TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS audit_logs (
    id TEXT PRIMARY KEY,
    tenant_id TEXT,
    actor_user_id TEXT,
    action TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id TEXT,
    before_snapshot TEXT,
    after_snapshot TEXT,
    ip TEXT,
    user_agent TEXT,
    created_at TEXT NOT NULL
  );
`;

const INDEXES = `
  CREATE INDEX IF NOT EXISTS idx_attendance_tenant_emp ON attendance_events(tenant_id, employee_id, server_recorded_at);
  CREATE INDEX IF NOT EXISTS idx_attendance_tenant_loc ON attendance_events(tenant_id, work_location_id, server_recorded_at);
  CREATE INDEX IF NOT EXISTS idx_qr_token ON qr_challenges(token_hash);
`;

async function init(): Promise<void> {
  if (usesPostgres) {
    const { Pool } = await import("pg");
    const needsSsl = !/localhost|127\.0\.0\.1/.test(CONNECTION_STRING) && !/sslmode=disable/.test(CONNECTION_STRING);
    pool = new Pool({
      connectionString: CONNECTION_STRING,
      max: 3,
      ssl: needsSsl ? { rejectUnauthorized: false } : undefined,
    });
    await pool.query(SCHEMA);
    await pool.query(INDEXES);
    markPgCounts();
    return;
  }

  const { DatabaseSync } = await import("node:sqlite");
  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const db = new DatabaseSync(DB_PATH);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec(SCHEMA);
  migrateSqlite(db);
  db.exec(INDEXES);
  // Older files miss columns that were added later.
  try { db.exec("ALTER TABLE tenant_memberships ADD COLUMN employee_id TEXT;"); } catch {}
  try { db.exec("ALTER TABLE users ADD COLUMN is_super_admin INTEGER NOT NULL DEFAULT 0;"); } catch {}
  sqlite = db;
}

/** Nothing to do for Postgres; kept so both drivers share one setup shape. */
function markPgCounts() {
  // COUNT() comes back as a string (bigint) unless the query casts it.
  // toPostgres() adds ::int for that reason.
}

// Attendance events created by an approved correction have no scan location,
// so work_location_id must be nullable.
function migrateSqlite(db: import("node:sqlite").DatabaseSync) {
  const row = db.prepare(`SELECT sql FROM sqlite_master WHERE type='table' AND name='attendance_events'`).get() as
    | { sql: string }
    | undefined;
  if (!row || !/work_location_id\s+TEXT\s+NOT NULL/i.test(row.sql)) return;
  db.exec("BEGIN");
  try {
    db.exec(
      `CREATE TABLE attendance_events_new (
        id TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL,
        employee_id TEXT NOT NULL,
        work_location_id TEXT,
        event_type TEXT NOT NULL,
        server_recorded_at TEXT NOT NULL,
        qr_challenge_id TEXT,
        latitude REAL,
        longitude REAL,
        location_accuracy_m REAL,
        validation_status TEXT NOT NULL DEFAULT 'valid',
        idempotency_key TEXT,
        source TEXT NOT NULL DEFAULT 'employee_web',
        risk_flags TEXT,
        created_at TEXT NOT NULL,
        FOREIGN KEY (tenant_id) REFERENCES tenants(id),
        FOREIGN KEY (employee_id) REFERENCES employees(id)
      )`
    );
    db.exec(`INSERT INTO attendance_events_new SELECT * FROM attendance_events`);
    db.exec(`DROP TABLE attendance_events`);
    db.exec(`ALTER TABLE attendance_events_new RENAME TO attendance_events`);
    db.exec("COMMIT");
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}

async function ensure(): Promise<void> {
  if (!ready) ready = init();
  return ready;
}

/* ------------------------------------------------------------- sql helpers */

/** Turns the shared "?" placeholders into Postgres "$1" and fixes COUNT() types. */
function toPostgres(sql: string): string {
  let n = 0;
  return sql
    .replace(/COUNT\s*\(\s*\*\s*\)/gi, "COUNT(*)::int")
    .replace(/COUNT\s*\(\s*DISTINCT\s+([^)]+)\)/gi, "COUNT(DISTINCT $1)::int")
    .replace(/\?/g, () => `$${++n}`);
}

/** Creates the tables and indexes if they are missing. Safe to call often. */
export async function dbReady(): Promise<void> {
  await ensure();
}

export async function dbAll<T = Row>(sql: string, params: unknown[] = []): Promise<T[]> {
  await ensure();
  if (pool) {
    const res = await pool.query(toPostgres(sql), params);
    return res.rows as T[];
  }
  return sqlite!.prepare(sql).all(...(params as never[])) as T[];
}

export async function dbGet<T = Row>(sql: string, params: unknown[] = []): Promise<T | undefined> {
  await ensure();
  if (pool) {
    const res = await pool.query(toPostgres(sql), params);
    return res.rows[0] as T | undefined;
  }
  return sqlite!.prepare(sql).get(...(params as never[])) as T | undefined;
}

export async function dbRun(sql: string, params: unknown[] = []): Promise<void> {
  await ensure();
  if (pool) {
    await pool.query(toPostgres(sql), params);
    return;
  }
  sqlite!.prepare(sql).run(...(params as never[]));
}

/** Runs several statements in one transaction. */
export async function dbTransaction(steps: Array<{ sql: string; params?: unknown[] }>): Promise<void> {
  await ensure();
  if (pool) {
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      for (const step of steps) await client.query(toPostgres(step.sql), step.params ?? []);
      await client.query("COMMIT");
    } catch (e) {
      await client.query("ROLLBACK");
      throw e;
    } finally {
      client.release();
    }
    return;
  }
  sqlite!.exec("BEGIN");
  try {
    for (const step of steps) sqlite!.prepare(step.sql).run(...((step.params ?? []) as never[]));
    sqlite!.exec("COMMIT");
  } catch (e) {
    sqlite!.exec("ROLLBACK");
    throw e;
  }
}

export async function closeDb(): Promise<void> {
  if (pool) {
    const p = pool;
    pool = null;
    ready = null;
    await p.end();
    return;
  }
  if (sqlite) {
    sqlite.close();
    sqlite = null;
  }
  ready = null;
}

export function nowIso(): string {
  return new Date().toISOString();
}
