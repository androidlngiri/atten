import { NextRequest } from "next/server";
import { verifyOtp } from "@/lib/otp";
import { createSession } from "@/lib/session";
import { getDb } from "@/lib/db";
import { ensureSeed, json, err } from "@/lib/api";

export async function POST(req: NextRequest) {
  ensureSeed();
  try {
    const body = await req.json();
    const phone = String(body.phone || "").trim();
    const code = String(body.code || "").trim();
    if (!phone || !code) return err("phone and code required");
    const ok = verifyOtp(phone, code);
    if (!ok) return err("invalid otp", 401);
    const db = getDb();
    const u = db.prepare(`SELECT id, is_super_admin FROM users WHERE phone_e164 = ?`).get(phone) as { id: string; is_super_admin: number } | undefined;
    if (!u) return err("unknown user", 404);
    // Platform owners start with no tenant and pick one from the platform page.
    if (u.is_super_admin) {
      await createSession(u.id, null, "super_admin");
      return json({ ok: true, tenantId: null, role: "super_admin" });
    }
    // find membership
    const m = db.prepare(`SELECT tenant_id, role FROM tenant_memberships WHERE user_id = ? AND status='active' ORDER BY activated_at DESC LIMIT 1`).get(u.id) as { tenant_id: string; role: string } | undefined;
    const tenantId = m?.tenant_id ?? null;
    const role = m?.role ?? "employee";
    await createSession(u.id, tenantId, role);
    return json({ ok: true, tenantId, role });
  } catch (e) {
    return err("bad request");
  }
}