import "./env";
import { after, test } from "node:test";
import assert from "node:assert/strict";
import { haversineMeters } from "../src/lib/geo";
import { kathmanduDate, kathmanduTime, toKathmandu } from "../src/lib/time";
import { issueChallenge, findChallenge } from "../src/lib/qr";
import { requestOtp, verifyOtp, toAakashNumber, otpMessage, aakashSmsProvider, getOtpProvider, mockOtpProvider, otpResendWaitSeconds } from "../src/lib/otp";
import { dbRun, closeDb } from "../src/lib/db";
import crypto from "node:crypto";
import { cleanupDb } from "./env";

after(async () => {
  await closeDb();
  await cleanupDb();
});

test("haversine: same point is zero", () => {
  assert.equal(haversineMeters(27.7172, 85.324, 27.7172, 85.324), 0);
});

test("haversine: one degree at the equator is about 111 km", () => {
  const d = haversineMeters(0, 0, 0, 1);
  assert.ok(Math.abs(d - 111_195) < 100, `got ${d}`);
});

test("haversine: Dipnagar to Murgiya is a few km", () => {
  const d = haversineMeters(27.7172, 85.324, 27.68, 85.35);
  assert.ok(d > 4_000 && d < 6_000, `got ${d}`);
});

test("kathmandu date crosses midnight at 18:15 UTC", () => {
  assert.equal(kathmanduDate("2026-01-01T18:00:00Z"), "2026-01-01");
  assert.equal(kathmanduDate("2026-01-01T19:00:00Z"), "2026-01-02");
});

test("kathmandu time is UTC+5:45", () => {
  assert.equal(kathmanduTime("2026-01-01T04:15:00Z"), "10:00:00");
  assert.match(toKathmandu("2026-01-01T04:15:00Z"), /10:00/);
});

test("QR challenge is found by raw token and not by a tampered token", async () => {
  const tenantId = crypto.randomUUID();
  await dbRun(`INSERT INTO tenants (id, legal_name, display_name, slug, status, timezone, created_at) VALUES (?,?,?,?,?,?,?)`, [
    tenantId, "Unit Tenant", "Unit", `unit-${tenantId}`, "active", "Asia/Kathmandu", new Date().toISOString(),
  ]);

  const issued = await issueChallenge(tenantId, "loc-1", "kiosk-1", 30);
  const found = await findChallenge(issued.rawToken);
  assert.ok(found);
  assert.equal(found?.tenant_id, tenantId);
  assert.equal(found?.status, "active");
  assert.equal(await findChallenge(issued.rawToken + "x"), null);
});

test("expired QR challenge keeps a past expiry", async () => {
  const tenantId = crypto.randomUUID();
  await dbRun(`INSERT INTO tenants (id, legal_name, display_name, slug, status, timezone, created_at) VALUES (?,?,?,?,?,?,?)`, [
    tenantId, "Unit Tenant 2", "Unit2", `unit2-${tenantId}`, "active", "Asia/Kathmandu", new Date().toISOString(),
  ]);

  const issued = await issueChallenge(tenantId, "loc-1", "kiosk-1", 1);
  const hash = crypto.createHash("sha256").update(issued.rawToken).digest("hex");
  await dbRun(`UPDATE qr_challenges SET expires_at = ? WHERE token_hash = ?`, [new Date(Date.now() - 1000).toISOString(), hash]);
  const found = await findChallenge(issued.rawToken);
  assert.ok(found);
  assert.ok(new Date(found!.expires_at).getTime() < Date.now());
});

test("OTP: wrong code fails, correct code works once", async () => {
  const phone = "+9779000000001";
  const code = await requestOtp(phone);
  assert.match(code, /^\d{6}$/);

  assert.equal(await verifyOtp(phone, code === "000000" ? "111111" : "000000"), false);
  assert.equal(await verifyOtp(phone, code), true);
  assert.equal(await verifyOtp(phone, code), false, "used OTP must not work again");
});

test("OTP: locks after five wrong attempts", async () => {
  const phone = "+9779000000002";
  const code = await requestOtp(phone);
  const wrong = code === "000000" ? "111111" : "000000";
  for (let i = 0; i < 5; i++) await verifyOtp(phone, wrong);
  assert.equal(await verifyOtp(phone, code), false);
});

test("OTP: expired code is rejected", async () => {
  const phone = "+9779000000003";
  const code = await requestOtp(phone);
  await dbRun(`UPDATE otp_challenges SET expires_at = ? WHERE phone_e164 = ?`, [new Date(Date.now() - 1000).toISOString(), phone]);
  assert.equal(await verifyOtp(phone, code), false);
});

test("OTP: a second code is blocked for the resend window", async () => {
  const phone = "+9779000000004";
  assert.equal(await otpResendWaitSeconds(phone), 0);
  await requestOtp(phone);
  const wait = await otpResendWaitSeconds(phone);
  assert.ok(wait > 50 && wait <= 60, `got ${wait}`);
});

test("Aakash: +977 number becomes a 10-digit national number", () => {
  assert.equal(toAakashNumber("+9779811111111"), "9811111111");
  assert.equal(toAakashNumber("9811111111"), "9811111111");
  assert.throws(() => toAakashNumber("+15551234567"));
});

test("Aakash: OTP message holds the code", () => {
  const text = otpMessage("123456");
  assert.match(text, /123456/);
  assert.ok(text.length < 160, "one SMS part");
});

test("Aakash: provider posts the v3 form fields", async () => {
  const calls: { url: string; body: string }[] = [];
  const fakeFetch = (async (url: string, init: RequestInit) => {
    calls.push({ url, body: String(init.body) });
    return new Response(JSON.stringify({ error: false, message: "queued" }), { status: 200 });
  }) as unknown as typeof fetch;

  const provider = aakashSmsProvider({ authToken: "secret-token", fetchImpl: fakeFetch });
  await provider.send("+9779811111111", "445566");

  assert.equal(calls.length, 1);
  assert.match(calls[0].url, /\/sms\/v3\/send$/);
  const form = new URLSearchParams(calls[0].body);
  assert.equal(form.get("auth_token"), "secret-token");
  assert.equal(form.get("to"), "9811111111");
  assert.match(form.get("text") ?? "", /445566/);
});

test("Aakash: provider throws on rejected token and hides the token", async () => {
  const fakeFetch = (async () =>
    new Response(JSON.stringify({ error: true, message: "The provided Auth Token is not valid." }), { status: 200 })) as unknown as typeof fetch;
  const provider = aakashSmsProvider({ authToken: "secret-token", fetchImpl: fakeFetch });
  await assert.rejects(
    () => provider.send("+9779811111111", "445566"),
    (e: Error) => e.message.includes("Auth Token") && !e.message.includes("secret-token")
  );
});

test("OTP sender: mock unless a token is set", () => {
  const old = { p: process.env.OTP_PROVIDER, t: process.env.AAKASH_SMS_AUTH_TOKEN };
  delete process.env.OTP_PROVIDER;
  delete process.env.AAKASH_SMS_AUTH_TOKEN;
  assert.equal(getOtpProvider().name, mockOtpProvider.name);

  process.env.AAKASH_SMS_AUTH_TOKEN = "secret-token";
  assert.equal(getOtpProvider().name, "aakash");

  process.env.OTP_PROVIDER = "mock";
  assert.equal(getOtpProvider().name, "mock");

  process.env.OTP_PROVIDER = "aakash";
  delete process.env.AAKASH_SMS_AUTH_TOKEN;
  assert.throws(() => getOtpProvider(), /AAKASH_SMS_AUTH_TOKEN/);

  if (old.p === undefined) delete process.env.OTP_PROVIDER;
  else process.env.OTP_PROVIDER = old.p;
  if (old.t === undefined) delete process.env.AAKASH_SMS_AUTH_TOKEN;
  else process.env.AAKASH_SMS_AUTH_TOKEN = old.t;
});
