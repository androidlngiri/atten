"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Alert,
  Badge,
  Card,
  Empty,
  Loading,
  PageHeader,
  SectionTitle,
  StatCard,
  Table,
  Td,
  TextLink,
  fmtDateTime,
  fmtTime,
  statusTone,
} from "@/components/ui";

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-slate-100 py-2 text-sm last:border-0">
      <span className="text-slate-500">{label}</span>
      <span className="text-right font-medium text-slate-800">{value}</span>
    </div>
  );
}

function EmployeeDetailContent() {
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const [data, setData] = useState<any>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    fetch(`/api/employees/${id}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setData)
      .catch(() => setErr("Could not load this employee."));
  }, [id]);

  if (err)
    return (
      <div>
        <Alert>{err}</Alert>
        <p className="mt-4">
          <TextLink href="/admin/employees">← Back to employees</TextLink>
        </p>
      </div>
    );

  if (!data) return <Loading />;

  const e = data.employee;
  const events: any[] = data.events || [];
  const corrections: any[] = data.corrections || [];
  const pending = corrections.filter((c) => c.status === "pending").length;
  const lastPunch = events[0];

  return (
    <div>
      <div className="mb-2 text-sm">
        <TextLink href="/admin/employees">← All employees</TextLink>
      </div>
      <PageHeader
        title={e.full_name}
        subtitle={`${e.employee_code} · ${e.designation || "No designation"} · ${e.branch_name || "No branch"}`}
        actions={<Badge tone={statusTone(e.employment_status)}>{e.employment_status}</Badge>}
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Punches"
          value={events.length}
          hint={events.length === 50 ? "Newest 50" : "All recorded"}
          tone="indigo"
          href={`/admin/attendance?employee=${e.id}`}
        />
        <StatCard
          label="Last punch"
          value={fmtTime(lastPunch?.server_recorded_at)}
          hint={lastPunch ? lastPunch.event_type : "None yet"}
          tone="green"
          href={`/admin/attendance?employee=${e.id}`}
        />
        <StatCard
          label="Corrections"
          value={corrections.length}
          hint={pending ? `${pending} pending` : "None pending"}
          tone={pending ? "amber" : "indigo"}
          href={`/admin/corrections?employee=${e.id}`}
        />
        <StatCard
          label="Shift"
          value={e.start_time ? String(e.start_time).slice(0, 5) : "—"}
          hint={e.shift_name || "No shift set"}
          tone="indigo"
          href={`/admin/shifts`}
        />
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <Card>
          <SectionTitle>Details</SectionTitle>
          <Row label="Phone" value={<span className="tabular-nums">{e.phone}</span>} />
          <Row label="Branch" value={e.branch_name || "—"} />
          <Row
            label="Department"
            value={
              e.department_name ? (
                <TextLink href={`/admin/employees?department=${e.department_id}`}>
                  {e.department_name}
                </TextLink>
              ) : (
                "—"
              )
            }
          />
          <Row label="Shift" value={e.shift_name || "—"} />
          <Row
            label="Work location"
            value={
              e.work_location_name ? (
                <TextLink href={`/admin/kiosks?location=${e.work_location_id}`}>
                  {e.work_location_name}
                </TextLink>
              ) : (
                "—"
              )
            }
          />
          <Row label="Joined" value={e.joined_on || "—"} />
        </Card>

        <Card>
          <SectionTitle>Recent punches</SectionTitle>
          {events.length === 0 ? (
            <Empty>No punches recorded for this person.</Empty>
          ) : (
            <div className="divide-y divide-slate-100">
              {events.slice(0, 6).map((ev) => (
                <div key={ev.id} className="flex items-center justify-between py-2 text-sm">
                  <span className="flex items-center gap-2">
                    <Badge tone={ev.event_type === "IN" ? "green" : "red"}>{ev.event_type}</Badge>
                    <span className="tabular-nums text-slate-600">
                      {fmtDateTime(ev.server_recorded_at)}
                    </span>
                  </span>
                  <span className="text-xs text-slate-500">{ev.location_name ?? "—"}</span>
                </div>
              ))}
            </div>
          )}
          <div className="mt-3">
            <TextLink href={`/admin/attendance?employee=${e.id}`}>See all punches →</TextLink>
          </div>
        </Card>
      </div>

      <div className="mt-6">
        <h2 className="mb-3 text-sm font-semibold text-slate-700">Correction requests</h2>
        <Table head={["Date", "Type", "Time", "Reason", "Status"]}>
          {corrections.map((c) => (
            <tr key={c.id} className="hover:bg-slate-50">
              <Td className="tabular-nums">{c.target_date}</Td>
              <Td>
                <Badge tone={c.requested_event_type === "IN" ? "green" : "red"}>
                  {c.requested_event_type}
                </Badge>
              </Td>
              <Td className="tabular-nums">{c.requested_time}</Td>
              <Td className="max-w-xs truncate" title={c.reason}>
                {c.reason}
              </Td>
              <Td>
                <Badge tone={statusTone(c.status)}>{c.status}</Badge>
              </Td>
            </tr>
          ))}
          {corrections.length === 0 && (
            <tr>
              <td colSpan={5}>
                <Empty>No correction requests from this person.</Empty>
              </td>
            </tr>
          )}
        </Table>
      </div>

      <p className="mt-4 text-xs text-slate-500">
        Need a change?{" "}
        <Link
          href={`/admin/corrections?employee=${e.id}`}
          className="font-medium text-indigo-600 hover:underline"
        >
          Review corrections
        </Link>{" "}
        or{" "}
        <Link href="/admin/reports" className="font-medium text-indigo-600 hover:underline">
          export the CSV
        </Link>
        .
      </p>
    </div>
  );
}

export default function EmployeeDetailPage() {
  return (
    <Suspense fallback={<Loading />}>
      <EmployeeDetailContent />
    </Suspense>
  );
}
