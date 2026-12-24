import { NextRequest } from "next/server";
import { err, json } from "@/lib/api";
import { needsOwner } from "@/lib/owner";
import { getOtpProvider, otpResendWaitSeconds, requestOtp } from "@/lib/otp";
import { COUNTRY_CODE, isNepaliMobile, normalizePhone } from "@/lib/phone";

/**
 * First run only: sends a code to the phone that will own the platform.
 * Once an owner exists this route refuses, so it cannot be used to spy.
 */
export async function POST(req: NextRequest) {
  if (!(await needsOwner())) return err("the platform already has an owner", 409);
  let body: { phone?: string };
  try {
    body = await req.json();
  } catch {
    return err("bad request");
  }
  const national = String(body.phone ?? "").replace(/\D/g, "");
  if (!isNepaliMobile(national)) return err("enter a 10 digit mobile number");
  const phone = normalizePhone(national) ?? COUNTRY_CODE + national;

  const wait = await otpResendWaitSeconds(phone);
  if (wait > 0) {
    const res = err(`wait ${wait} seconds before asking for another code`, 429);
    res.headers.set("Retry-After", String(wait));
    return res;
  }

  const code = await requestOtp(phone, "setup");
  try {
    await getOtpProvider().send(phone, code);
  } catch (e) {
    console.error("[SETUP] send failed:", e instanceof Error ? e.message : e);
    return err("could not send the code", 502);
  }
  return json({ ok: true });
}
