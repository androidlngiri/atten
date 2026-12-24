import { NextRequest } from "next/server";
import { requestOtp, getOtpProvider, otpResendWaitSeconds } from "@/lib/otp";
import { json, err } from "@/lib/api";
import { dbGet, dbRun, nowIso } from "@/lib/db";
import { normalizePhone } from "@/lib/phone";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const phone = normalizePhone(String(body.phone || ""));
    if (!phone) return err("enter a 10 digit mobile number");
    // Only a known phone may log in.
    const u = await dbGet(`SELECT id FROM users WHERE phone_e164 = ?`, [phone]);
    if (!u) return err("unknown phone", 404);
    const wait = await otpResendWaitSeconds(phone);
    if (wait > 0) {
      const res = err(`wait ${wait} seconds before asking for another code`, 429);
      res.headers.set("Retry-After", String(wait));
      return res;
    }
    const code = await requestOtp(phone);
    try {
      const provider = getOtpProvider();
      await provider.send(phone, code);
    } catch (sendError) {
      // Do not leave a live code behind when the SMS did not go out.
      await dbRun(`UPDATE otp_challenges SET consumed_at = ? WHERE phone_e164 = ? AND consumed_at IS NULL`, [nowIso(), phone]);
      console.error("[OTP] send failed:", sendError instanceof Error ? sendError.message : sendError);
      return err("could not send code, try again", 502);
    }
    return json({ ok: true });
  } catch (e) {
    return err("bad request");
  }
}
