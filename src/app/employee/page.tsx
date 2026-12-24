"use client";
import { useEffect, useState } from "react";
import {
  Alert,
  Badge,
  ButtonLink,
  Card,
  Empty,
  Loading,
  PageHeader,
  StatCard,
  Table,
  Td,
  fmtDateTime,
  fmtTime,
  statusTone,
} from "@/components/ui";

export default function EmployeeDashboard() {
  const [events, setEvents] = useState<any[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setName(d.user?.fullName ?? ""))
      .catch(() => {});
    fetch("/api/attendance")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => setEvents(d.events || []))
      .catch(() => setErr("Could not load your attendance."));
  }, []);

  const today = now ? now.toLocaleDateString("en-CA", { timeZone: "Asia/Kathmandu" }) : "";
  const todayEvents = (events || []).filter(
    (e) =>
      e.server_recorded_at &&
      new Date(e.server_recorded_at).toLocaleDateString("en-CA", { timeZone: "Asia/Kathmandu" }) ===
        today
  );
  const lastIn = todayEvents.find((e) => e.event_type === "IN");
  const lastOut = todayEvents.filter((e) => e.event_type === "OUT").pop();
  const open = !!lastIn && !lastOut;

  return (
    <div>
      <PageHeader
        title={name ? `Hello, ${name.split(" ")[0]}` : "My dashboard"}
        subtitle={
          now
            ? now.toLocaleDateString("en-GB", {
                timeZone: "Asia/Kathmandu",
                weekday: "long",
                day: "2-digit",
                month: "long",
                year: "numeric",
              })
            : "Today"
        }
        actions={<ButtonLink href="/employee/scan">Punch now</ButtonLink>}
      />

      {err && <Alert>{err}</Alert>}
      {!events && !err && <Loading />}

      {events && (
        <>
          <div className="mb-4">
            <Badge tone={open ? "green" : "slate"}>
              {open ? "You are punched in" : "You are not punched in"}
            </Badge>
          </div>

          <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
            <StatCard label="Punched in today" value={fmtTime(lastIn?.server_recorded_at)} tone="green" />
            <StatCard label="Punched out today" value={fmtTime(lastOut?.server_recorded_at)} tone="red" />
            <StatCard
              label="Today punches"
              value={todayEvents.length}
              tone="indigo"
              hint="IN and OUT count as two"
            />
          </div>

          <div className="mt-6">
            <h2 className="mb-3 text-sm font-semibold text-slate-700">Recent punches</h2>
            <Table head={["Type", "Time (NPT)", "Location", "Status"]}>
              {events.slice(0, 10).map((e) => (
                <tr key={e.id} className="hover:bg-slate-50">
                  <Td>
                    <Badge tone={e.event_type === "IN" ? "green" : "red"}>{e.event_type}</Badge>
                  </Td>
                  <Td className="tabular-nums">{fmtDateTime(e.server_recorded_at)}</Td>
                  <Td>{e.location_name ?? "—"}</Td>
                  <Td>
                    <Badge tone={statusTone(e.validation_status)}>
                      {e.validation_status ?? "—"}
                    </Badge>
                  </Td>
                </tr>
              ))}
              {events.length === 0 && (
                <tr>
                  <td colSpan={4}>
                    <Empty>No punches yet. Scan the kiosk QR to start.</Empty>
                  </td>
                </tr>
              )}
            </Table>
          </div>

          <Card className="mt-4 bg-indigo-50/50 text-sm text-slate-600">
            A punch is accepted only inside the work location radius and only if the QR code is
            current. Ask your admin if the app says you are too far away.
          </Card>
        </>
      )}
    </div>
  );
}
