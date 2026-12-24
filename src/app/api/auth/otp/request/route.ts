import { NextRequest } from "next/server";
import { requestOtp, getOtpProvider, otpResendWaitSeconds } from "@/lib/otp";
import { ensureSeed, json, err } from "@/lib/api";
import { getDb, nowIso } from "@/lib/db";

export async function POST(req: NextRequest) {
  ensureSeed();
  try {
    const body = await req.json();
    const phone = String(body.phone || "").trim();
    if (!phone) return err("phone required");
    // ensure user exists? For demo, allow any phone? We'll require existing user for login.
    const db = getDb();
    const u = db.prepare(`SELECT id FROM users WHERE phone_e164 = ?`).get(phone);
    if (!u) return err("unknown phone", 404);
    const wait = otpResendWaitSeconds(phone);
    if (wait > 0) {
      const res = err(`wait ${wait} seconds before asking for another code`, 429);
      res.headers.set("Retry-After", String(wait));
      return res;
    }
    const code = requestOtp(phone);
    try {
      const provider = getOtpProvider();
      await provider.send(phone, code);
    } catch (sendError) {
      // Do not leave a live code behind when the SMS did not go out.
      db.prepare(`UPDATE otp_challenges SET consumed_at = ? WHERE phone_e164 = ? AND consumed_at IS NULL`).run(nowIso(), phone);
      console.error("[OTP] send failed:", sendError instanceof Error ? sendError.message : sendError);
      return err("could not send code, try again", 502);
    }
    return json({ ok: true });
  } catch (e) {
    return err("bad request");
  }
}
