"use client";
import { useEffect, useState } from "react";
import QRCode from "qrcode";

export default function KioskQrPage() {
  const [kioskId, setKioskId] = useState("");
  const [credential, setCredential] = useState("");
  const [paired, setPaired] = useState(false);
  const [token, setToken] = useState("");
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [now, setNow] = useState<number | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const k = params.get("kioskId");
    const c = params.get("credential");
    if (k && c) {
      setKioskId(k);
      setCredential(c);
      setPaired(true);
    }
  }, []);

  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!paired) return;
    let cancelled = false;
    const fetchQr = async () => {
      try {
        const res = await fetch(
          `/api/kiosk/qr?kioskId=${encodeURIComponent(kioskId)}&credential=${encodeURIComponent(credential)}`
        );
        const d = await res.json();
        if (!res.ok) {
          setErr(d.error || "Could not load the QR code.");
          return;
        }
        setErr(null);
        setToken(d.token);
        setExpiresAt(d.expiresAt);
        const url = await QRCode.toDataURL(d.token, {
          width: 640,
          margin: 1,
          color: { dark: "#0f172a", light: "#ffffff" },
        });
        if (!cancelled) setQrDataUrl(url);
      } catch (e) {
        setErr(e instanceof Error ? e.message : "Network error.");
      }
    };
    fetchQr();
    const interval = setInterval(fetchQr, 25000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [paired, kioskId, credential]);

  if (!paired) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-900 px-4 text-white">
        <div className="w-full max-w-sm space-y-4 rounded-2xl bg-slate-800 p-6 ring-1 ring-white/10">
          <div>
            <h1 className="text-xl font-semibold">Pair this kiosk</h1>
            <p className="mt-1 text-sm text-slate-400">
              Enter the kiosk ID and credential from the admin console.
            </p>
          </div>
          <input
            placeholder="Kiosk ID"
            className="w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-sm text-white placeholder:text-slate-500"
            value={kioskId}
            onChange={(e) => setKioskId(e.target.value)}
          />
          <input
            placeholder="Credential"
            className="w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-sm text-white placeholder:text-slate-500"
            value={credential}
            onChange={(e) => setCredential(e.target.value)}
          />
          <button
            onClick={() => setPaired(true)}
            className="w-full rounded-lg bg-indigo-500 py-2 text-sm font-medium hover:bg-indigo-400"
          >
            Pair kiosk
          </button>
        </div>
      </div>
    );
  }

  const total = 30;
  const nowDate = now === null ? null : new Date(now);
  const left =
    expiresAt && nowDate
      ? Math.max(
          0,
          Math.min(total, Math.round((new Date(expiresAt).getTime() - nowDate.getTime()) / 1000))
        )
      : total;
  const pct = (left / total) * 100;
  const clock = nowDate
    ? nowDate.toLocaleTimeString("en-GB", {
        timeZone: "Asia/Kathmandu",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      })
    : "--:--";
  const date = nowDate
    ? nowDate.toLocaleDateString("en-GB", {
        timeZone: "Asia/Kathmandu",
        weekday: "long",
        day: "2-digit",
        month: "long",
      })
    : "";

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center gap-7 overflow-hidden bg-[#0b1220] px-6 py-10 text-white">
      <div className="bg-grid absolute inset-0 opacity-40" aria-hidden />
      <div
        className="absolute -top-32 left-1/2 h-80 w-[36rem] -translate-x-1/2 rounded-full bg-indigo-600/20 blur-3xl"
        aria-hidden
      />

      <div className="relative flex items-center gap-2.5 self-start">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-400 to-indigo-600 font-display text-base ring-1 ring-white/20">
          A
        </div>
        <span className="text-sm font-medium tracking-tight text-slate-300">Atten</span>
      </div>

      <div className="relative text-center">
        <div className="font-display text-6xl leading-none tabular-nums">{clock}</div>
        <div className="mt-2 text-sm text-slate-400">{date} · Nepal time</div>
      </div>

      <div className="relative rounded-3xl bg-white p-6 shadow-[0_30px_80px_-30px_rgba(79,70,229,0.55)]">
        {qrDataUrl ? (
          <img
            src={qrDataUrl}
            alt="Attendance QR code"
            className="h-[min(60vw,340px)] w-[min(60vw,340px)]"
          />
        ) : (
          <div className="flex h-[min(60vw,340px)] w-[min(60vw,340px)] items-center justify-center text-sm text-slate-400">
            {err ? "QR not available" : "Loading QR…"}
          </div>
        )}
      </div>

      <div className="relative w-full max-w-md text-center">
        <h1 className="font-display text-3xl leading-tight">Scan to punch in or out</h1>
        <p className="mt-1 text-sm text-slate-400">
          Open Atten on your phone, then use the camera on the punch page.
        </p>

        <div className="mt-5">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className={`h-full rounded-full transition-[width] duration-1000 ease-linear ${
                left <= 5 ? "bg-rose-400" : "bg-emerald-400"
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>
          <p className="mt-2 text-xs text-slate-400">
            Code refreshes in {left}s{token ? "" : " · waiting for server"}
          </p>
        </div>

        {err && (
          <p className="mt-4 rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{err}</p>
        )}
      </div>
    </div>
  );
}
