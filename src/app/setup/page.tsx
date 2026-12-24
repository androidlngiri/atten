"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Field, Input, PhoneInput } from "@/components/ui";

/**
 * First run only. The person who opens this page with a real phone becomes the
 * platform owner. After that the page says the platform is already set up.
 */
export default function SetupPage() {
  const router = useRouter();
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [phone, setPhone] = useState("");
  const [fullName, setFullName] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/setup")
      .then((r) => r.json())
      .then((d) => setAllowed(Boolean(d.needsOwner)))
      .catch(() => setAllowed(null));
  }, []);

  const sendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/setup/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not send the code.");
        return;
      }
      setStep("code");
    } catch {
      setError("Network error. Try again.");
    } finally {
      setLoading(false);
    }
  };

  const claim = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/setup/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, code, fullName }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not finish setup.");
        return;
      }
      router.push("/superadmin");
    } catch {
      setError("Network error. Try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-paper px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0b1220] font-display text-xl text-white">A</div>
          <span className="text-lg font-medium tracking-tight text-slate-900">Atten</span>
        </div>

        <div className="rounded-3xl border border-slate-200/90 bg-white p-7 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_24px_48px_-32px_rgba(16,24,40,0.5)] sm:p-8">
          <h1 className="font-display text-3xl leading-tight text-slate-900">Set up the platform</h1>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-500">
            This is the first run. The number you confirm here becomes the platform owner. You can add your
            organizations and their admins after that.
          </p>

          {error && (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>
          )}

          {allowed === false ? (
            <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
              This platform already has an owner. <a className="underline" href="/login">Sign in</a>.
            </div>
          ) : step === "phone" ? (
            <form className="mt-6 space-y-5" onSubmit={sendCode}>
              <Field label="Your name" hint="Shown in the platform owner screens.">
                <Input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Full name" required />
              </Field>
              <Field label="Mobile number" hint="Type the 10 digit number. We add +977 for you.">
                <PhoneInput value={phone} onChange={setPhone} placeholder="98XXXXXXXX" required />
              </Field>
              <Button type="submit" disabled={loading || phone.length !== 10} className="w-full">
                {loading ? "Sending…" : "Send code"}
              </Button>
            </form>
          ) : (
            <form className="mt-6 space-y-5" onSubmit={claim}>
              <Field label="6 digit code" hint={`Sent to +977 ${phone}. The code lasts 5 minutes.`}>
                <Input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  placeholder="123456"
                  className="py-3 text-center text-xl tracking-[0.5em]"
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                  required
                />
              </Field>
              <Button type="submit" disabled={loading || code.length !== 6} className="w-full">
                {loading ? "Finishing…" : "Make this number the owner"}
              </Button>
              <button
                type="button"
                onClick={() => {
                  setStep("phone");
                  setCode("");
                  setError(null);
                }}
                className="w-full text-center text-sm text-slate-500 hover:text-slate-900"
              >
                Use a different number
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
