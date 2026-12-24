import { NextRequest } from "next/server";
import { err, json } from "@/lib/api";
import { claimOwner, needsOwner } from "@/lib/owner";
import { verifyOtp } from "@/lib/otp";
import { COUNTRY_CODE, isNepaliMobile, normalizePhone } from "@/lib/phone";
import { createSession } from "@/lib/session";

/** First run only: checks the code and creates the one platform owner. */
export async function POST(req: NextRequest) {
  if (!(await needsOwner())) return err("the platform already has an owner", 409);
  let body: { phone?: string; code?: string; fullName?: string };
  try {
    body = await req.json();
  } catch {
    return err("bad request");
  }
  const national = String(body.phone ?? "").replace(/\D/g, "");
  const code = String(body.code ?? "").replace(/\D/g, "");
  if (!isNepaliMobile(national)) return err("enter a 10 digit mobile number");
  if (code.length !== 6) return err("enter the 6 digit code");
  const phone = normalizePhone(national) ?? COUNTRY_CODE + national;

  if (!(await verifyOtp(phone, code, "setup"))) return err("wrong or expired code", 401);

  const owner = await claimOwner(phone, String(body.fullName ?? "").trim());
  if (!owner) return err("the platform already has an owner", 409);

  await createSession(owner.id, null, "super_admin");
  return json({ ok: true });
}
