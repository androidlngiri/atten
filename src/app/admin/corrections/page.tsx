"use client";
import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Alert,
  Badge,
  Button,
  Empty,
  FilterTabs,
  Loading,
  PageHeader,
  Table,
  Td,
  TextLink,
  statusTone,
} from "@/components/ui";
import RowLink from "@/components/RowLink";

function CorrectionsPageContent() {
  const search = useSearchParams();
  const statusFilter = search.get("status") || "all";
  const employeeFilter = search.get("employee") || "";
  const [items, setItems] = useState<any[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = () =>
    fetch("/api/corrections")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => setItems(d.requests || []))
      .catch(() => setErr("Could not load correction requests."));

  useEffect(() => {
    load();
  }, []);

  const act = async (id: string, status: string) => {
    setBusy(id);
    setErr(null);
    try {
      const res = await fetch("/api/corrections", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setErr(d.error || "Could not update the request.");
        return;
      }
      load();
    } finally {
      setBusy(null);
    }
  };

  const all = useMemo(() => items || [], [items]);
  const rows = useMemo(
    () =>
      all.filter(
        (r) =>
          (statusFilter === "all" || r.status === statusFilter) &&
          (!employeeFilter || r.employee_id === employeeFilter)
      ),
    [all, statusFilter, employeeFilter]
  );

  const count = (s: string) => all.filter((r) => r.status === s).length;
  const pending = count("pending");
  const person = employeeFilter ? all.find((r) => r.employee_id === employeeFilter) : null;

  return (
    <div>
      <PageHeader
        title="Corrections"
        subtitle={
          person
            ? `Requests from ${person.full_name ?? "this employee"} to fix a punch.`
            : "Requests from employees to fix a missing or wrong punch."
        }
        actions={items ? <Badge tone={pending ? "amber" : "slate"}>{pending} pending</Badge> : null}
      />

      {err && (
        <div className="mb-4">
          <Alert>{err}</Alert>
        </div>
      )}
      {employeeFilter && (
        <p className="mb-3 text-sm text-slate-600">
          Showing one employee. <TextLink href="/admin/corrections">Show all requests</TextLink>
        </p>
      )}
      {!items && <Loading />}
      {items && (
        <>
          <FilterTabs
            active={statusFilter === "all" ? "/admin/corrections" : `/admin/corrections?status=${statusFilter}`}
            items={[
              { label: "All", href: "/admin/corrections", count: all.length },
              { label: "Pending", href: "/admin/corrections?status=pending", count: pending },
              {
                label: "Approved",
                href: "/admin/corrections?status=approved",
                count: count("approved"),
              },
              {
                label: "Rejected",
                href: "/admin/corrections?status=rejected",
                count: count("rejected"),
              },
            ]}
          />
          <Table head={["Employee", "Date", "Type", "Time", "Reason", "Status", "Action"]}>
            {rows.map((r) => (
              <RowLink key={r.id} href={`/admin/employees/${r.employee_id}`}>
                <Td>
                  <Link
                    href={`/admin/employees/${r.employee_id}`}
                    onClick={(e) => e.stopPropagation()}
                    className="block font-medium text-slate-900 hover:text-indigo-600"
                  >
                    {r.full_name ?? "—"}
                  </Link>
                  <div className="text-xs text-slate-500">{r.employee_code}</div>
                </Td>
                <Td className="tabular-nums">{r.target_date}</Td>
                <Td>
                  <Badge tone={r.requested_event_type === "IN" ? "green" : "red"}>
                    {r.requested_event_type}
                  </Badge>
                </Td>
                <Td className="tabular-nums">{r.requested_time}</Td>
                <Td className="max-w-xs truncate" title={r.reason}>
                  {r.reason}
                </Td>
                <Td>
                  <Badge tone={statusTone(r.status)}>{r.status}</Badge>
                </Td>
                <Td>
                  {r.status === "pending" ? (
                    <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
                      <Button
                        size="sm"
                        variant="success"
                        disabled={busy === r.id}
                        onClick={() => act(r.id, "approved")}
                      >
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        disabled={busy === r.id}
                        onClick={() => act(r.id, "rejected")}
                      >
                        Reject
                      </Button>
                    </div>
                  ) : (
                    <span className="text-xs text-slate-400">—</span>
                  )}
                </Td>
              </RowLink>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={7}>
                  <Empty>
                    No {statusFilter === "all" ? "" : statusFilter} requests.{" "}
                    <TextLink href="/admin/corrections">Show all</TextLink>
                  </Empty>
                </td>
              </tr>
            )}
          </Table>
          <p className="mt-3 text-xs text-slate-500">
            Click a row to open the employee record. Approved requests add a punch to{" "}
            <Link href="/admin/attendance" className="text-indigo-500 hover:underline">
              Attendance
            </Link>
            .
          </p>
        </>
      )}
    </div>
  );
}

export default function CorrectionsPage() {
  return (
    <Suspense fallback={<Loading />}>
      <CorrectionsPageContent />
    </Suspense>
  );
}
