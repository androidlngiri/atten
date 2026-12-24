import { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { dbAll, dbRun } from "@/lib/db";
import { ensureSeed, json, err } from "@/lib/api";
import crypto from "node:crypto";

export async function GET() {
  await ensureSeed();
  const u = await getCurrentUser();
  if (!u?.tenantId) return err("unauthorized", 401);
  const rows = await dbAll(`SELECT * FROM departments WHERE tenant_id = ? ORDER BY name`, [u.tenantId]);
  return json({ departments: rows });
}

export async function POST(req: NextRequest) {
  await ensureSeed();
  const u = await getCurrentUser();
  if (!u?.tenantId) return err("unauthorized", 401);
  if (!["org_admin", "super_admin", "hr_manager"].includes(u.role)) return err("forbidden", 403);
  const b = await req.json();
  const id = crypto.randomUUID();
  await dbRun(`INSERT INTO departments (id, tenant_id, name, code, created_at) VALUES (?,?,?,?,?)`, [
    id,
    u.tenantId,
    b.name,
    b.code,
    new Date().toISOString(),
  ]);
  return json({ id }, 201);
}
