"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Field, Input, PhoneInput } from "@/components/ui";

export default function LoginPage() {
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [needsOwner, setNeedsOwner] = useState(false);

  useEffect(() => {
    fetch("/api/setup")
      .then((r) => r.json())
      .then((d) => setNeedsOwner(Boolean(d.needsOwner)))
      .catch(() => setNeedsOwner(false));
  }, []);

  const requestOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/otp/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not send the code.");
        return;
      }
      setStep("otp");
    } catch {
      setError("Network error. Check the server and try again.");
    } finally {
      setLoading(false);
    }
  };

  const verifyOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, code: otp }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Wrong code. Try again.");
        return;
      }
      if (data.role === "employee") router.push("/employee");
      else if (data.role === "super_admin") router.push("/superadmin");
      else router.push("/admin");
    } catch {
      setError("Network error. Check the server and try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-paper">
      {/* brand panel */}
      <div className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-[#0b1220] p-12 text-white lg:flex">
        <div className="bg-grid absolute inset-0 opacity-60" aria-hidden />
        <div
          className="absolute -left-24 top-1/3 h-96 w-96 rounded-full bg-indigo-600/25 blur-3xl"
          aria-hidden
        />
        <div className="relative flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-400 to-indigo-600 font-display text-xl shadow-[0_6px_18px_-6px_rgba(79,70,229,0.9)] ring-1 ring-white/20">
            A
          </div>
          <span className="text-lg font-medium tracking-tight">Atten</span>
        </div>

        <div className="relative max-w-md">
          <h1 className="font-display text-5xl leading-[1.05]">
            Every punch, in time,
            <br />
            on record.
          </h1>
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-slate-400">
            Scan the kiosk QR at your work location to punch in or out. Admins see each punch as it
            happens, with the location and the server time attached.
          </p>

          <ul className="mt-9 space-y-3 text-sm text-slate-300">
            {[
              "QR code at each work location, fresh every 30 seconds",
              "Every punch is stamped with the server time",
              "Managers approve corrections before they count",
            ].map((line) => (
              <li key={line} className="flex items-start gap-3">
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  aria-hidden
                  className="mt-0.5 shrink-0 text-indigo-400"
                >
                  <path d="m5 12.5 4.5 4.5L19 7" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {line}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-slate-500">All times shown in Asia/Kathmandu.</p>
      </div>

      {/* form */}
      <div className="flex flex-1 items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0b1220] font-display text-xl text-white">
              A
            </div>
            <span className="text-lg font-medium tracking-tight text-slate-900">Atten</span>
          </div>

          <div className="rounded-3xl border border-slate-200/90 bg-white p-7 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_24px_48px_-32px_rgba(16,24,40,0.5)] sm:p-8">
            <h2 className="font-display text-3xl leading-tight text-slate-900">Sign in</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-500">
              {step === "phone"
                ? "Enter your phone number. We will send a 6 digit code."
                : `Enter the code sent to +977 ${phone}.`}
            </p>

            {error && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {error}
              </div>
            )}

            {step === "phone" ? (
              <form className="mt-6 space-y-5" onSubmit={requestOTP}>
                <Field label="Mobile number" hint="Type the 10 digit number. We add +977 for you.">
                  <PhoneInput
                    id="phone"
                    placeholder="98XXXXXXXX"
                    required
                    value={phone}
                    onChange={setPhone}
                  />
                </Field>
                <Button type="submit" disabled={loading || phone.length !== 10} className="w-full">
                  {loading ? "Sending…" : "Send code"}
                </Button>
                {needsOwner && (
                  <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                    No owner exists yet. <a className="underline" href="/setup">Set up the platform</a> first.
                  </p>
                )}
              </form>
            ) : (
              <form className="mt-6 space-y-5" onSubmit={verifyOTP}>
                <Field label="6 digit code" hint="The code is valid for 5 minutes.">
                  <Input
                    id="otp"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    placeholder="123456"
                    className="py-3 text-center text-xl tracking-[0.5em]"
                    required
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                  />
                </Field>
                <Button type="submit" disabled={loading} className="w-full">
                  {loading ? "Checking…" : "Sign in"}
                </Button>
                <button
                  type="button"
                  onClick={() => {
                    setStep("phone");
                    setOtp("");
                    setError(null);
                  }}
                  className="w-full text-center text-sm text-slate-500 hover:text-slate-900"
                >
                  Use a different number
                </button>
              </form>
            )}
          </div>

          <p className="mt-6 text-center text-xs text-slate-400">
            Trouble signing in? Ask your admin to check your phone number.
          </p>
        </div>
      </div>
    </div>
  );
}
