"use client";
import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Alert,
  Badge,
  Empty,
  FilterTabs,
  Loading,
  PageHeader,
  Table,
  Td,
  TextLink,
  fmtDateTime,
  statusTone,
} from "@/components/ui";

function HistoryPageContent() {
  const search = useSearchParams();
  const typeFilter = search.get("type") || "all";
  const [events, setEvents] = useState<any[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [type, setType] = useState(typeFilter);

  useEffect(() => {
    setType(typeFilter);
  }, [typeFilter]);

  useEffect(() => {
    fetch("/api/attendance")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => setEvents(d.events || []))
      .catch(() => setErr("Could not load your history."));
  }, []);

  const rows = useMemo(
    () => (events || []).filter((e) => (type === "all" ? true : e.event_type === type)),
    [events, type]
  );

  const count = (t: string) => (events || []).filter((e) => e.event_type === t).length;

  return (
    <div>
      <PageHeader
        title="My history"
        subtitle={`${events?.length ?? 0} punches, newest first. Times are Nepal time.`}
        actions={
          <Link
            href="/employee/scan"
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-500"
          >
            Punch now
          </Link>
        }
      />

      {err && <Alert>{err}</Alert>}
      {!events && !err && <Loading />}

      {events && (
        <>
          <FilterTabs
            active={type === "all" ? "/employee/history" : `/employee/history?type=${type}`}
            items={[
              { label: "All punches", href: "/employee/history", count: events.length },
              { label: "IN only", href: "/employee/history?type=IN", count: count("IN") },
              { label: "OUT only", href: "/employee/history?type=OUT", count: count("OUT") },
            ]}
          />

          <Table head={["Type", "Time (NPT)", "Location", "Status"]}>
            {rows.map((e) => (
              <tr key={e.id} className="hover:bg-slate-50">
                <Td>
                  <Badge tone={e.event_type === "IN" ? "green" : "red"}>{e.event_type}</Badge>
                </Td>
                <Td className="tabular-nums">{fmtDateTime(e.server_recorded_at)}</Td>
                <Td>{e.location_name ?? "—"}</Td>
                <Td>
                  <Badge tone={statusTone(e.validation_status)}>{e.validation_status ?? "—"}</Badge>
                </Td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={4}>
                  <Empty>
                    No punches found.{" "}
                    <TextLink href="/employee/history">Show all punches</TextLink>
                  </Empty>
                </td>
              </tr>
            )}
          </Table>
          <p className="mt-3 text-xs text-slate-500">
            A punch is missing?{" "}
            <TextLink href="/employee/corrections" className="text-xs">
              Ask your admin to fix it
            </TextLink>
            .
          </p>
        </>
      )}
    </div>
  );
}

export default function HistoryPage() {
  return (
    <Suspense fallback={<Loading />}>
      <HistoryPageContent />
    </Suspense>
  );
}
