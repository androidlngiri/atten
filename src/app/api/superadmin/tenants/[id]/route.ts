import { NextRequest } from "next/server";
import { getSuperAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { ensureSeed, json, err } from "@/lib/api";

/** Suspend or reactivate one organization. */
export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  ensureSeed();
  const u = await getSuperAdmin();
  if (!u) return err("forbidden", 403);
  const { id } = await ctx.params;
  let body: { status?: string };
  try {
    body = await req.json();
  } catch {
    return err("bad request");
  }
  const status = String(body.status ?? "");
  if (!["active", "suspended"].includes(status)) return err("status must be active or suspended");
  const db = getDb();
  const row = db.prepare(`SELECT id FROM tenants WHERE id = ?`).get(id);
  if (!row) return err("unknown organization", 404);
  db.prepare(`UPDATE tenants SET status = ? WHERE id = ?`).run(status, id);
  return json({ ok: true, id, status });
}
