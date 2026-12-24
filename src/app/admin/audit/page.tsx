"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Alert,
  Empty,
  Input,
  Loading,
  PageHeader,
  Table,
  Td,
  TextLink,
  fmtDateTime,
} from "@/components/ui";

/** Where each kind of audit entry can be opened. */
function entityHref(type: string, id: string): string | null {
  switch (type) {
    case "employee":
      return `/admin/employees/${id}`;
    case "correction":
      return `/admin/corrections`;
    case "attendance_event":
      return `/admin/attendance`;
    case "branch":
      return `/admin/branches`;
    case "work_location":
      return `/admin/locations`;
    case "kiosk":
      return `/admin/kiosks`;
    case "shift":
      return `/admin/shifts`;
    case "tenant":
      return `/superadmin`;
    default:
      return null;
  }
}

const LINKED_TYPES = ["employee", "correction", "attendance_event", "branch", "work_location", "kiosk", "shift", "tenant"];

export default function AuditPage() {
  const [logs, setLogs] = useState<any[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [type, setType] = useState("");

  useEffect(() => {
    fetch("/api/audit")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => setLogs(d.logs || []))
      .catch(() => setErr("Could not load the audit log."));
  }, []);

  const rows = useMemo(
    () =>
      (logs || []).filter((l) => {
        const hay = `${l.action} ${l.entity_type} ${l.entity_id} ${l.actor_user_id}`.toLowerCase();
        if (q.trim() && !hay.includes(q.trim().toLowerCase())) return false;
        if (type && l.entity_type !== type) return false;
        return true;
      }),
    [logs, q, type]
  );

  const types = useMemo(
    () => Array.from(new Set((logs || []).map((l) => l.entity_type))).sort(),
    [logs]
  );

  return (
    <div>
      <PageHeader
        title="Audit log"
        subtitle={`${logs?.length ?? 0} changes, newest first, with the person who made each one.`}
      />

      {err && <Alert>{err}</Alert>}
      {!logs && !err && <Loading />}

      {logs && (
        <>
          <div className="mb-4 flex flex-wrap gap-2">
            <Input
              placeholder="Search action, entity or actor"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="max-w-xs"
            />
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none"
            >
              <option value="">All entity types</option>
              {types.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <span className="self-center text-sm text-slate-500">{rows.length} entries</span>
            {(q || type) && (
              <button
                type="button"
                onClick={() => {
                  setQ("");
                  setType("");
                }}
                className="self-center text-xs font-medium text-indigo-600 hover:underline"
              >
                Clear filters
              </button>
            )}
          </div>

          <Table head={["Time (NPT)", "Action", "Entity", "Actor"]}>
            {rows.map((l) => {
              const href = entityHref(l.entity_type, String(l.entity_id));
              return (
                <tr key={l.id} className="hover:bg-slate-50">
                  <Td className="tabular-nums">{fmtDateTime(l.created_at)}</Td>
                  <Td className="font-medium text-slate-900">{l.action}</Td>
                  <Td className="font-mono text-xs">
                    {href ? (
                      <Link href={href} className="text-indigo-600 hover:underline">
                        {l.entity_type}:{String(l.entity_id).slice(0, 8)}
                      </Link>
                    ) : (
                      <>
                        {l.entity_type}:{String(l.entity_id).slice(0, 8)}
                      </>
                    )}
                  </Td>
                  <Td className="font-mono text-xs">{String(l.actor_user_id).slice(0, 8)}</Td>
                </tr>
              );
            })}
            {rows.length === 0 && (
              <tr>
                <td colSpan={4}>
                  <Empty>
                    No entries match this filter.{" "}
                    <TextLink href="/admin/audit">Show all</TextLink>
                  </Empty>
                </td>
              </tr>
            )}
          </Table>
          <p className="mt-3 text-xs text-slate-500">
            Entity links open the record. Types that have no page stay as plain text. Linked types:{" "}
            {LINKED_TYPES.join(", ")}.
          </p>
        </>
      )}
    </div>
  );
}
