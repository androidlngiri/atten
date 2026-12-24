import { NextRequest } from "next/server";
import crypto from "node:crypto";
import { getSuperAdmin } from "@/lib/auth";
import { dbAll, dbGet, dbTransaction, nowIso } from "@/lib/db";
import { ensureSeed, json, err } from "@/lib/api";

type TenantRow = {
  id: string;
  display_name: string;
  legal_name: string;
  slug: string;
  status: string;
  created_at: string;
  employees: number;
  members: number;
  punches: number;
  last_punch: string | null;
};

const LIST_SQL = `
  SELECT t.id, t.display_name, t.legal_name, t.slug, t.status, t.created_at,
    (SELECT COUNT(*) FROM employees e WHERE e.tenant_id = t.id AND e.employment_status = 'active') AS employees,
    (SELECT COUNT(*) FROM tenant_memberships m WHERE m.tenant_id = t.id AND m.status = 'active') AS members,
    (SELECT COUNT(*) FROM attendance_events a WHERE a.tenant_id = t.id) AS punches,
    (SELECT MAX(a.server_recorded_at) FROM attendance_events a WHERE a.tenant_id = t.id) AS last_punch
  FROM tenants t
  ORDER BY t.created_at DESC
`;

export async function GET() {
  await ensureSeed();
  const u = await getSuperAdmin();
  if (!u) return err("forbidden", 403);
  const rows = await dbAll<TenantRow>(LIST_SQL);
  return json({ tenants: rows });
}

/** Accepts 9857076195, 9779857076195 or +9779857076195. */
function normalizePhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  if (/^9779\d{9}$/.test(digits)) return `+${digits}`;
  if (/^9\d{9}$/.test(digits)) return `+977${digits}`;
  return null;
}

export async function POST(req: NextRequest) {
  await ensureSeed();
  const u = await getSuperAdmin();
  if (!u) return err("forbidden", 403);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return err("bad request");
  }

  const displayName = String(body.displayName ?? "").trim();
  const slug = String(body.slug ?? "")
    .trim()
    .toLowerCase();
  const adminPhone = normalizePhone(String(body.adminPhone ?? ""));
  const adminName = String(body.adminName ?? "").trim() || "Org admin";

  if (!displayName) return err("organization name required");
  if (!/^[a-z0-9][a-z0-9-]{1,30}$/.test(slug)) return err("slug must be 2-31 letters, numbers or dashes");
  if (!adminPhone) return err("admin phone must be a Nepali mobile number");

  if (await dbGet(`SELECT id FROM tenants WHERE slug = ?`, [slug])) return err("slug already used", 409);

  const tenantId = crypto.randomUUID();
  const existingUser = await dbGet<{ id: string }>(`SELECT id FROM users WHERE phone_e164 = ?`, [adminPhone]);
  const userId = existingUser?.id ?? crypto.randomUUID();
  const steps: Array<{ sql: string; params: unknown[] }> = [
    {
      sql: `INSERT INTO tenants (id, legal_name, display_name, slug, status, timezone, created_at) VALUES (?,?,?,?,?,?,?)`,
      params: [tenantId, String(body.legalName ?? "").trim() || displayName, displayName, slug, "active", "Asia/Kathmandu", nowIso()],
    },
    {
      sql: `INSERT INTO attendance_policies (id, tenant_id, work_location_id, qr_ttl_seconds, geofence_enforcement, max_accuracy_m, duplicate_window_minutes, active, created_at)
            VALUES (?,?,?,?,?,?,?,?,?)`,
      params: [crypto.randomUUID(), tenantId, null, 30, 1, 50, 5, 1, nowIso()],
    },
  ];
  if (!existingUser) {
    steps.push({
      sql: `INSERT INTO users (id, phone_e164, full_name, status, created_at) VALUES (?,?,?,?,?)`,
      params: [userId, adminPhone, adminName, "active", nowIso()],
    });
  }
  steps.push({
    sql: `INSERT INTO tenant_memberships (id, tenant_id, user_id, role, status, activated_at, invited_at) VALUES (?,?,?,?,?,?,?)`,
    params: [crypto.randomUUID(), tenantId, userId, "org_admin", "active", nowIso(), nowIso()],
  });

  try {
    await dbTransaction(steps);
  } catch (e) {
    console.error("[SUPERADMIN] create tenant failed:", e instanceof Error ? e.message : e);
    return err("could not create organization", 500);
  }

  return json({ id: tenantId, slug, adminPhone }, 201);
}
