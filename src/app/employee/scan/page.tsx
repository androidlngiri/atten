"use client";
import { useEffect, useRef, useState } from "react";
import { Alert, Button, Card, Field, Input, PageHeader, SectionTitle } from "@/components/ui";

export default function ScanPage() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [token, setToken] = useState("");
  const [eventType, setEventType] = useState("IN");
  const [pos, setPos] = useState<{ lat: number; lon: number; acc: number } | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [sending, setSending] = useState(false);

  const findLocation = () => {
    if (!navigator.geolocation) {
      setErr("This browser cannot give your location.");
      return;
    }
    setPos(null);
    navigator.geolocation.getCurrentPosition(
      (p) => setPos({ lat: p.coords.latitude, lon: p.coords.longitude, acc: p.coords.accuracy }),
      (e) => setErr("Location error: " + e.message),
      { enableHighAccuracy: true, timeout: 15000 }
    );
  };

  useEffect(() => {
    findLocation();
  }, []);

  const stopScan = () => {
    setScanning(false);
    const v = videoRef.current;
    const stream = v?.srcObject as MediaStream | null;
    stream?.getTracks().forEach((t) => t.stop());
    if (v) v.srcObject = null;
  };

  type DetectorCtor = new (opts: { formats: string[] }) => {
    detect: (src: HTMLVideoElement) => Promise<{ rawValue: string }[]>;
  };

  const startScan = async () => {
    setScanning(true);
    setErr(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      const BD = (window as unknown as { BarcodeDetector?: DetectorCtor }).BarcodeDetector;
      if (BD) {
        const detector = new BD({ formats: ["qr_code"] });
        const loop = async () => {
          if (!videoRef.current || videoRef.current.readyState < 2) {
            requestAnimationFrame(loop);
            return;
          }
          try {
            const codes = await detector.detect(videoRef.current);
            if (codes && codes.length) {
              setToken(codes[0].rawValue);
              stopScan();
              return;
            }
          } catch {}
          requestAnimationFrame(loop);
        };
        loop();
      } else {
        setErr("This browser cannot read QR codes. Paste the token below instead.");
      }
    } catch (e) {
      setErr("Camera error: " + (e instanceof Error ? e.message : "could not open"));
      setScanning(false);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setMsg(null);
    if (!pos) {
      setErr("Location not ready. Allow location access, then try again.");
      return;
    }
    if (!token) {
      setErr("No QR code yet. Scan the kiosk screen.");
      return;
    }
    setSending(true);
    try {
      const res = await fetch("/api/attendance/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          eventType,
          latitude: pos.lat,
          longitude: pos.lon,
          accuracy: pos.acc,
          idempotencyKey: `${Date.now()}-${Math.random()}`,
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        setErr(d.error || "Punch failed.");
        return;
      }
      setMsg(
        `Recorded ${d.eventType} at ${new Date(d.recordedAt).toLocaleTimeString("en-GB", {
          timeZone: "Asia/Kathmandu",
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        })} (Nepal time)`
      );
      setToken("");
    } catch {
      setErr("Network error. Check the server.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div>
      <PageHeader title="Punch in or out" subtitle="Scan the QR code on the kiosk screen." />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <SectionTitle>Punch type</SectionTitle>
          <div className="grid grid-cols-2 gap-3">
            {["IN", "OUT"].map((t) => (
              <button
                key={t}
                onClick={() => setEventType(t)}
                className={`rounded-xl border px-4 py-4 text-left transition-colors ${
                  eventType === t
                    ? t === "IN"
                      ? "border-emerald-500 bg-emerald-50 ring-2 ring-emerald-500/20"
                      : "border-rose-500 bg-rose-50 ring-2 ring-rose-500/20"
                    : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <span className="block text-lg font-semibold text-slate-900">{t}</span>
                <span className="block text-xs text-slate-500">
                  {t === "IN" ? "Start of the work day" : "End of the work day"}
                </span>
              </button>
            ))}
          </div>

          <div className="mt-6">
            <SectionTitle>QR code</SectionTitle>
            {!scanning ? (
              <Button onClick={startScan} variant="secondary">
                Open camera
              </Button>
            ) : (
              <Button onClick={stopScan} variant="secondary">
                Stop camera
              </Button>
            )}
            <video
              ref={videoRef}
              className={`mt-3 w-full max-w-sm rounded-xl bg-slate-900 ${scanning ? "" : "hidden"}`}
              playsInline
              muted
            />
            <Field label="Or paste the token" className="mt-3">
              <Input
                placeholder="Paste the token here"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                className="font-mono text-xs"
              />
            </Field>
          </div>

          <form onSubmit={submit} className="mt-6">
            <Button type="submit" disabled={sending} className="w-full py-3 text-base">
              {sending ? "Sending…" : `Submit ${eventType}`}
            </Button>
          </form>

          {msg && (
            <div className="mt-4">
              <Alert tone="success">{msg}</Alert>
            </div>
          )}
          {err && (
            <div className="mt-4">
              <Alert>{err}</Alert>
            </div>
          )}
        </Card>

        <Card className="order-first lg:order-none">
          <SectionTitle>Your location</SectionTitle>
          {pos ? (
            <div className="space-y-2 text-sm">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                <span className="font-medium text-slate-800">Location ready</span>
              </div>
              <div className="font-mono text-xs text-slate-600 tabular-nums">
                {pos.lat.toFixed(5)}, {pos.lon.toFixed(5)}
              </div>
              <div className="text-xs text-slate-500">Accuracy ±{Math.round(pos.acc)} m</div>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <span className="h-2 w-2 animate-pulse rounded-full bg-amber-400" />
              Waiting for location…
            </div>
          )}
          <Button onClick={findLocation} variant="secondary" size="sm" className="mt-4">
            Refresh location
          </Button>
          <p className="mt-4 text-xs text-slate-500">
            Keep the phone still and stand near the work location. A weak GPS signal can fail the
            distance check.
          </p>
        </Card>
      </div>
    </div>
  );
}
