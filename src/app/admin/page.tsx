"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Badge,
  ButtonLink,
  Card,
  Empty,
  Loading,
  SectionTitle,
  StatCard,
  Alert,
  fmtDateTime,
} from "@/components/ui";

export default function AdminDashboard() {
  const [data, setData] = useState<any>(null);
  const [events, setEvents] = useState<any[] | null>(null);
  const [corrections, setCorrections] = useState<any[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [clock, setClock] = useState("");
  const [today, setToday] = useState("");

  useEffect(() => {
    const tick = () =>
      setClock(
        new Date().toLocaleTimeString("en-GB", {
          timeZone: "Asia/Kathmandu",
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        })
      );
    tick();
    setToday(
      new Date().toLocaleDateString("en-GB", {
        timeZone: "Asia/Kathmandu",
        weekday: "long",
        day: "2-digit",
        month: "long",
        year: "numeric",
      })
    );
    const t = setInterval(tick, 30000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    fetch("/api/reports/summary")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setData)
      .catch(() => setErr("Could not load the summary."));
    fetch("/api/attendance")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => setEvents(d.events || []))
      .catch(() => setEvents([]));
    fetch("/api/corrections")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => setCorrections(d.requests || []))
      .catch(() => setCorrections([]));
  }, []);

  const pending = corrections.filter((c) => c.status === "pending");
  const recent = (events || []).slice(0, 5);

  return (
    <div>
      <div className="relative mb-6 overflow-hidden rounded-2xl bg-[#0b1220] px-6 py-6 text-white shadow-[0_18px_40px_-30px_rgba(11,18,32,0.9)] sm:px-8">
        <div className="bg-grid absolute inset-0 opacity-50" aria-hidden />
        <div
          className="absolute -right-16 -top-24 h-64 w-64 rounded-full bg-indigo-600/25 blur-3xl"
          aria-hidden
        />
        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div className="min-w-0">
            <p className="text-xs text-slate-400">{today || "\u00a0"}</p>
            <h1 className="mt-1 font-display text-4xl leading-tight">Dashboard</h1>
            <p className="mt-2 max-w-lg text-sm leading-relaxed text-slate-400">
              Today at a glance. All times are Nepal time. Click any number to open the records
              behind it.
            </p>
          </div>
          <div className="flex items-end gap-4">
            <div className="text-right">
              <div className="font-display text-4xl leading-none tabular-nums">
                {clock || "--:--"}
              </div>
              <div className="mt-1 text-[11px] text-slate-400">Nepal time</div>
            </div>
            <ButtonLink href="/admin/attendance" variant="secondary">
              View attendance
            </ButtonLink>
          </div>
        </div>
      </div>

      {err && <Alert>{err}</Alert>}
      {!data && !err && <Loading />}

      {data && (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard
              label="Active employees"
              value={data.totalEmployees ?? 0}
              tone="indigo"
              hint="Open the staff list"
              href="/admin/employees?status=active"
            />
            <StatCard
              label="Punched in today"
              value={data.todayIn ?? 0}
              tone="green"
              hint="See IN punches"
              href="/admin/attendance?type=IN"
            />
            <StatCard
              label="Punched out today"
              value={data.todayOut ?? 0}
              tone="red"
              hint="See OUT punches"
              href="/admin/attendance?type=OUT"
            />
            <StatCard
              label="Pending corrections"
              value={data.pendingCorrections ?? 0}
              tone="amber"
              hint="Review requests"
              href="/admin/corrections?status=pending"
            />
          </div>

          <div className="mt-6 grid gap-4 lg:grid-cols-2">
            <Card>
              <div className="flex items-center justify-between">
                <SectionTitle>Recent punches</SectionTitle>
                <Link
                  href="/admin/attendance"
                  className="text-xs font-medium text-indigo-600 hover:underline"
                >
                  See all →
                </Link>
              </div>
              {!events ? (
                <Loading label="Loading punches…" />
              ) : recent.length === 0 ? (
                <Empty>No punches yet. Create a kiosk and scan the QR.</Empty>
              ) : (
                <div className="divide-y divide-slate-100">
                  {recent.map((e) => (
                    <Link
                      key={e.id}
                      href={`/admin/employees/${e.employee_id}`}
                      className="flex items-center justify-between gap-3 rounded-lg px-2 py-2.5 text-sm hover:bg-indigo-50/50"
                    >
                      <span className="min-w-0">
                        <span className="block truncate font-medium text-slate-800">
                          {e.full_name ?? "—"}
                        </span>
                        <span className="block truncate text-xs text-slate-500">
                          {e.location_name ?? "Unknown location"}
                        </span>
                      </span>
                      <span className="flex shrink-0 items-center gap-2">
                        <Badge tone={e.event_type === "IN" ? "green" : "red"}>{e.event_type}</Badge>
                        <span className="tabular-nums text-xs text-slate-500">
                          {fmtDateTime(e.server_recorded_at)}
                        </span>
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </Card>

            <Card>
              <div className="flex items-center justify-between">
                <SectionTitle>Waiting for you</SectionTitle>
                <Link
                  href="/admin/corrections"
                  className="text-xs font-medium text-indigo-600 hover:underline"
                >
                  All requests →
                </Link>
              </div>
              {pending.length === 0 ? (
                <Empty>No correction requests are waiting.</Empty>
              ) : (
                <div className="divide-y divide-slate-100">
                  {pending.slice(0, 5).map((c) => (
                    <Link
                      key={c.id}
                      href={`/admin/corrections?employee=${c.employee_id}`}
                      className="flex items-center justify-between gap-3 rounded-lg px-2 py-2.5 text-sm hover:bg-indigo-50/50"
                    >
                      <span className="min-w-0">
                        <span className="block truncate font-medium text-slate-800">
                          {c.full_name ?? "—"}
                        </span>
                        <span className="block truncate text-xs text-slate-500">{c.reason}</span>
                      </span>
                      <span className="shrink-0 text-xs tabular-nums text-slate-500">
                        {c.target_date} · {c.requested_time}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </Card>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <Card>
              <SectionTitle>Quick links</SectionTitle>
              <div className="mt-1 grid gap-2">
                {[
                  ["/admin/kiosks", "Kiosk displays", "Pair a screen at a work location"],
                  ["/admin/employees", "Employees", "Add people and assign shifts"],
                  ["/admin/corrections", "Corrections", "Approve or reject requests"],
                  ["/admin/reports", "Reports", "Download the CSV export"],
                  ["/admin/audit", "Audit log", "See every change and who made it"],
                ].map(([href, title, sub]) => (
                  <Link
                    key={href}
                    href={href}
                    className="flex items-center justify-between rounded-lg border border-slate-200 px-4 py-3 text-sm hover:border-indigo-200 hover:bg-indigo-50/40"
                  >
                    <span>
                      <span className="block font-medium text-slate-800">{title}</span>
                      <span className="block text-xs text-slate-500">{sub}</span>
                    </span>
                    <span className="text-slate-400">→</span>
                  </Link>
                ))}
              </div>
            </Card>

            <Card>
              <SectionTitle>Status</SectionTitle>
              <div className="mt-1 space-y-2 text-sm text-slate-600">
                <div className="flex items-center justify-between">
                  <span>Server time</span>
                  <Badge tone="green">{clock || "—"} NPT</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span>Punch window</span>
                  <span className="text-slate-500">Duplicate punch blocked for 5 minutes</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>QR validity</span>
                  <Link href="/admin/kiosks" className="text-indigo-600 hover:underline">
                    30 seconds, then a new code →
                  </Link>
                </div>
                <div className="flex items-center justify-between">
                  <span>Pending corrections</span>
                  <Badge tone={pending.length ? "amber" : "slate"}>{pending.length}</Badge>
                </div>
                <p className="pt-2 text-xs text-slate-400">
                  Approved corrections appear in{" "}
                  <Link href="/admin/attendance" className="text-indigo-500 hover:underline">
                    Attendance
                  </Link>
                  .
                </p>
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
