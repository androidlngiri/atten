"use client";
import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Alert,
  Badge,
  Empty,
  FilterTabs,
  Input,
  Loading,
  PageHeader,
  Select,
  Table,
  Td,
  TextLink,
  fmtDateTime,
  statusTone,
} from "@/components/ui";
import RowLink from "@/components/RowLink";

function AttendancePageContent() {
  const search = useSearchParams();
  const employeeFilter = search.get("employee") || "";
  const locationFilter = search.get("location") || "";
  const typeFilter = search.get("type") || "all";

  const [events, setEvents] = useState<any[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [type, setType] = useState(typeFilter);

  useEffect(() => {
    setType(typeFilter);
  }, [typeFilter]);

  useEffect(() => {
    fetch("/api/attendance")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => setEvents(d.events || []))
      .catch(() => setErr("Could not load attendance."));
  }, []);

  const rows = useMemo(() => {
    let list = events || [];
    if (employeeFilter) list = list.filter((e) => e.employee_id === employeeFilter);
    if (locationFilter) list = list.filter((e) => e.work_location_id === locationFilter);
    if (type !== "all") list = list.filter((e) => e.event_type === type);
    if (q.trim()) {
      const s = q.trim().toLowerCase();
      list = list.filter(
        (e) =>
          (e.full_name || "").toLowerCase().includes(s) ||
          (e.employee_code || "").toLowerCase().includes(s) ||
          (e.location_name || "").toLowerCase().includes(s)
      );
    }
    return list;
  }, [events, q, type, employeeFilter, locationFilter]);

  const person = employeeFilter ? (events || []).find((e) => e.employee_id === employeeFilter) : null;
  const place = locationFilter ? (events || []).find((e) => e.work_location_id === locationFilter) : null;
  const subtitle = person
    ? `Every punch by ${person.full_name ?? "this employee"}. Newest first.`
    : place
      ? `Every punch at ${place.location_name ?? "this work location"}. Newest first.`
      : "Every punch recorded by the server, newest first.";

  return (
    <div>
      <PageHeader
        title="Attendance"
        subtitle={subtitle}
        actions={
          <a
            href="/api/export/attendance"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-emerald-500"
          >
            Export CSV
          </a>
        }
      />

      {err && <Alert>{err}</Alert>}
      {!events && !err && <Loading />}

      {events && (
        <>
          {(employeeFilter || locationFilter) && (
            <div className="mb-3 flex flex-wrap items-center gap-2 text-sm text-slate-600">
              <span>Filtered:</span>
              {person && (
                <Badge tone="indigo">
                  {person.full_name} · {person.employee_code}
                </Badge>
              )}
              {place && <Badge tone="indigo">{place.location_name}</Badge>}
              <TextLink href="/admin/attendance" className="text-xs">
                Clear filter
              </TextLink>
            </div>
          )}

          <FilterTabs
            active={type === "all" ? "/admin/attendance" : `/admin/attendance?type=${type}`}
            items={[
              { label: "All types", href: "/admin/attendance", count: events.length },
              {
                label: "IN",
                href: "/admin/attendance?type=IN",
                count: (events || []).filter((e) => e.event_type === "IN").length,
              },
              {
                label: "OUT",
                href: "/admin/attendance?type=OUT",
                count: (events || []).filter((e) => e.event_type === "OUT").length,
              },
            ]}
          />

          <div className="mb-4 flex flex-wrap gap-2">
            <Input
              placeholder="Search name, code or location"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="max-w-xs"
            />
            <Select value={type} onChange={(e) => setType(e.target.value)} className="max-w-[10rem]">
              <option value="all">All types</option>
              <option value="IN">IN</option>
              <option value="OUT">OUT</option>
            </Select>
            <span className="self-center text-sm text-slate-500">{rows.length} records</span>
          </div>

          <Table head={["Employee", "Type", "Time (NPT)", "Location", "Status"]}>
            {rows.map((e) => (
              <RowLink key={e.id} href={`/admin/employees/${e.employee_id}`}>
                <Td>
                  <Link
                    href={`/admin/employees/${e.employee_id}`}
                    className="block font-medium text-slate-900 hover:text-indigo-600"
                  >
                    {e.full_name ?? "—"}
                  </Link>
                  <div className="text-xs text-slate-500">{e.employee_code}</div>
                </Td>
                <Td>
                  <Badge tone={e.event_type === "IN" ? "green" : "red"}>{e.event_type}</Badge>
                </Td>
                <Td className="tabular-nums">{fmtDateTime(e.server_recorded_at)}</Td>
                <Td>
                  {e.work_location_id ? (
                    <span onClick={(ev) => ev.stopPropagation()}>
                      <Link
                        href={`/admin/attendance?location=${e.work_location_id}`}
                        className="text-slate-700 hover:text-indigo-600 hover:underline"
                        onClick={(ev) => ev.stopPropagation()}
                      >
                        {e.location_name ?? "—"}
                      </Link>
                    </span>
                  ) : (
                    "—"
                  )}
                </Td>
                <Td>
                  <Badge tone={statusTone(e.validation_status)}>{e.validation_status ?? "—"}</Badge>
                </Td>
              </RowLink>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={5}>
                  <Empty>
                    No punches match this filter.{" "}
                    <TextLink href="/admin/attendance">Show all punches</TextLink>
                  </Empty>
                </td>
              </tr>
            )}
          </Table>
          <p className="mt-3 text-xs text-slate-500">
            Click a row to open the employee record. Click a location to see its punches.
          </p>
        </>
      )}
    </div>
  );
}

export default function AttendancePage() {
  return (
    <Suspense fallback={<Loading />}>
      <AttendancePageContent />
    </Suspense>
  );
}
