import crypto from "node:crypto";
import { dbAll, dbGet, dbRun, nowIso } from "./db";

export interface OtpProvider {
  name: string;
  send(phone: string, code: string): Promise<void>;
}

export const mockOtpProvider: OtpProvider = {
  name: "mock",
  async send(phone, code) {
    console.log(`[MOCK OTP] phone=${phone} code=${code}`);
  },
};

export const OTP_MESSAGE_TTL_MINUTES = 5;

export function otpMessage(code: string): string {
  return `Atten code: ${code}. It expires in ${OTP_MESSAGE_TTL_MINUTES} minutes. Do not share it.`;
}

/**
 * Aakash SMS wants plain 10-digit Nepali numbers ("9811111111"),
 * while the app stores E.164 ("+9779811111111").
 */
export function toAakashNumber(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 13 && digits.startsWith("977")) return digits.slice(3);
  if (digits.length === 10 && digits.startsWith("9")) return digits;
  throw new Error(`not a Nepali mobile number: ${phone}`);
}

export const AAKASH_SMS_URL = "https://sms.aakashsms.com/sms/v3/send";

export interface AakashOptions {
  authToken: string;
  url?: string;
  fetchImpl?: typeof fetch;
}

/** Sends the login code with the Aakash SMS v3 API (form POST). */
export function aakashSmsProvider(opts?: Partial<AakashOptions>): OtpProvider {
  return {
    name: "aakash",
    async send(phone, code) {
      const authToken = opts?.authToken ?? process.env.AAKASH_SMS_AUTH_TOKEN ?? "";
      if (!authToken) throw new Error("AAKASH_SMS_AUTH_TOKEN is not set");
      const url = opts?.url ?? process.env.AAKASH_SMS_URL ?? AAKASH_SMS_URL;
      const doFetch = opts?.fetchImpl ?? fetch;
      const body = new URLSearchParams({
        auth_token: authToken,
        to: toAakashNumber(phone),
        text: otpMessage(code),
      });
      const res = await doFetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
        body,
        signal: AbortSignal.timeout(10_000),
      });
      const raw = await res.text();
      let payload: { error?: boolean; message?: string } | null = null;
      try {
        payload = JSON.parse(raw) as { error?: boolean; message?: string };
      } catch {
        // Aakash can answer with plain text on gateway errors.
      }
      if (!res.ok || payload?.error !== false) {
        // Keep the token out of logs.
        throw new Error(`Aakash SMS failed (${res.status}): ${payload?.message ?? raw.slice(0, 200)}`);
      }
    },
  };
}

/**
 * Picks the sender from the environment.
 * OTP_PROVIDER=aakash (or just a token present) uses real SMS; anything else
 * uses the console mock. Production must never fall back to the mock.
 */
export function getOtpProvider(): OtpProvider {
  const choice = (process.env.OTP_PROVIDER ?? "").trim().toLowerCase();
  const hasToken = Boolean(process.env.AAKASH_SMS_AUTH_TOKEN);
  if (choice === "mock" || choice === "console") return mockOtpProvider;
  if (choice === "aakash" || choice === "sms") {
    if (!hasToken) throw new Error("OTP_PROVIDER=aakash but AAKASH_SMS_AUTH_TOKEN is not set");
    return aakashSmsProvider();
  }
  if (hasToken) return aakashSmsProvider();
  if (process.env.NODE_ENV === "production") {
    throw new Error("No SMS sender configured: set AAKASH_SMS_AUTH_TOKEN");
  }
  return mockOtpProvider;
}

export const OTP_RESEND_SECONDS = 60;
export const OTP_MAX_PER_HOUR = 5;

/**
 * Seconds the caller must wait before this phone may ask for another code.
 * 0 means a request is allowed. Real SMS costs money, so we limit resends.
 */
export async function otpResendWaitSeconds(phone: string): Promise<number> {
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const rows = await dbAll<{ created_at: string }>(
    `SELECT created_at FROM otp_challenges WHERE phone_e164 = ? AND created_at > ? ORDER BY created_at DESC`,
    [phone, since]
  );
  if (rows.length === 0) return 0;
  const newest = new Date(rows[0].created_at).getTime();
  const cooldown = Math.ceil((newest + OTP_RESEND_SECONDS * 1000 - Date.now()) / 1000);
  if (rows.length >= OTP_MAX_PER_HOUR) {
    const oldest = new Date(rows[rows.length - 1].created_at).getTime();
    const hourly = Math.ceil((oldest + 60 * 60 * 1000 - Date.now()) / 1000);
    return Math.max(0, cooldown, hourly);
  }
  return Math.max(0, cooldown);
}

export async function requestOtp(phone: string): Promise<string> {
  const code = String(Math.floor(100000 + Math.random() * 900000));
  const hash = crypto.createHash("sha256").update(code).digest("hex");
  const expires = new Date(Date.now() + OTP_MESSAGE_TTL_MINUTES * 60 * 1000).toISOString();
  // invalidate previous
  await dbRun(`UPDATE otp_challenges SET consumed_at = ? WHERE phone_e164 = ? AND consumed_at IS NULL`, [nowIso(), phone]);
  await dbRun(
    `INSERT INTO otp_challenges (id, phone_e164, purpose, code_hash, expires_at, attempts, created_at)
     VALUES (?,?,?,?,?,?,?)`,
    [crypto.randomUUID(), phone, "login", hash, expires, 0, nowIso()]
  );
  return code;
}

export async function verifyOtp(phone: string, code: string): Promise<boolean> {
  const row = await dbGet<{ id: string; code_hash: string; expires_at: string; attempts: number; consumed_at: string | null }>(
    `SELECT id, code_hash, expires_at, attempts, consumed_at FROM otp_challenges WHERE phone_e164 = ? AND purpose='login' ORDER BY created_at DESC LIMIT 1`,
    [phone]
  );
  if (!row || row.consumed_at) return false;
  if (new Date(row.expires_at) < new Date()) return false;
  if (row.attempts >= 5) return false;
  const hash = crypto.createHash("sha256").update(code).digest("hex");
  await dbRun(`UPDATE otp_challenges SET attempts = attempts + 1 WHERE id = ?`, [row.id]);
  if (hash !== row.code_hash) return false;
  await dbRun(`UPDATE otp_challenges SET consumed_at = ? WHERE id = ?`, [nowIso(), row.id]);
  return true;
}
