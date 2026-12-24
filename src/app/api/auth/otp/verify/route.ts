import { NextRequest } from "next/server";
import { verifyOtp } from "@/lib/otp";
import { createSession } from "@/lib/session";
import { dbGet } from "@/lib/db";
import { json, err } from "@/lib/api";
import { normalizePhone } from "@/lib/phone";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const phone = normalizePhone(String(body.phone || ""));
    const code = String(body.code || "").trim();
    if (!phone || !code) return err("phone and code required");
    const ok = await verifyOtp(phone, code);
    if (!ok) return err("invalid otp", 401);
    const u = await dbGet<{ id: string; is_super_admin: number }>(`SELECT id, is_super_admin FROM users WHERE phone_e164 = ?`, [
      phone,
    ]);
    if (!u) return err("unknown user", 404);
    // Platform owners start with no tenant and pick one from the platform page.
    if (u.is_super_admin) {
      await createSession(u.id, null, "super_admin");
      return json({ ok: true, tenantId: null, role: "super_admin" });
    }
    // find membership
    const m = await dbGet<{ tenant_id: string; role: string }>(
      `SELECT tenant_id, role FROM tenant_memberships WHERE user_id = ? AND status='active' ORDER BY activated_at DESC LIMIT 1`,
      [u.id]
    );
    const tenantId = m?.tenant_id ?? null;
    const role = m?.role ?? "employee";
    await createSession(u.id, tenantId, role);
    return json({ ok: true, tenantId, role });
  } catch (e) {
    return err("bad request");
  }
}
