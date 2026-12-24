"use client";
import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Alert,
  Badge,
  Button,
  Card,
  Empty,
  Field,
  Input,
  Loading,
  PageHeader,
  PhoneInput,
  SectionTitle,
  Select,
  Table,
  Td,
  TextLink,
  statusTone,
} from "@/components/ui";
import RowLink from "@/components/RowLink";

function EmployeesPageContent() {
  const search = useSearchParams();
  const [emps, setEmps] = useState<any[] | null>(null);
  const [branches, setBranches] = useState<any[]>([]);
  const [depts, setDepts] = useState<any[]>([]);
  const [locs, setLocs] = useState<any[]>([]);
  const [shifts, setShifts] = useState<any[]>([]);
  const [form, setForm] = useState<any>({});
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [q, setQ] = useState("");
  const [branch, setBranch] = useState(search.get("branch") || "");
  const [dept, setDept] = useState(search.get("department") || "");
  const [shift, setShift] = useState(search.get("shift") || "");
  const [status, setStatus] = useState(search.get("status") || "");

  const load = () => {
    fetch("/api/employees")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => setEmps(d.employees || []))
      .catch(() => setErr("Could not load employees."));
    fetch("/api/branches").then((r) => r.json()).then((d) => setBranches(d.branches || []));
    fetch("/api/departments").then((r) => r.json()).then((d) => setDepts(d.departments || []));
    fetch("/api/locations").then((r) => r.json()).then((d) => setLocs(d.locations || []));
    fetch("/api/shifts").then((r) => r.json()).then((d) => setShifts(d.shifts || []));
  };

  useEffect(() => {
    load();
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setMsg(null);
    setSaving(true);
    try {
      const res = await fetch("/api/employees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const d = await res.json();
      if (!res.ok) {
        setErr(d.error || "Could not add the employee.");
        return;
      }
      setMsg("Employee added.");
      setForm({});
      load();
    } finally {
      setSaving(false);
    }
  };

  const rows = useMemo(() => {
    let list = emps || [];
    if (branch) list = list.filter((e) => e.branch_id === branch);
    if (dept) list = list.filter((e) => e.department_id === dept);
    if (shift) list = list.filter((e) => e.shift_id === shift);
    if (status) list = list.filter((e) => e.employment_status === status);
    if (q.trim()) {
      const s = q.trim().toLowerCase();
      list = list.filter(
        (e) =>
          (e.full_name || "").toLowerCase().includes(s) ||
          (e.employee_code || "").toLowerCase().includes(s) ||
          (e.phone || "").includes(s)
      );
    }
    return list;
  }, [emps, q, branch, dept, shift, status]);

  const filtered = Boolean(q || branch || dept || shift || status);

  return (
    <div>
      <PageHeader
        title="Employees"
        subtitle="Add people and assign their shift and work location. Click a person to open their record."
      />

      {err && (
        <div className="mb-4">
          <Alert>{err}</Alert>
        </div>
      )}
      {msg && (
        <div className="mb-4">
          <Alert tone="success">{msg}</Alert>
        </div>
      )}

      <Card className="mb-6">
        <SectionTitle>Add an employee</SectionTitle>
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
          <Field label="Employee code">
            <Input
              placeholder="E004"
              value={form.employeeCode || ""}
              onChange={(e) => setForm({ ...form, employeeCode: e.target.value })}
              required
            />
          </Field>
          <Field label="Full name">
            <Input
              placeholder="Ram Bahadur"
              value={form.fullName || ""}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              required
            />
          </Field>
          <Field label="Mobile number" hint="Type the 10 digit number. We add +977 for you.">
            <PhoneInput
              placeholder="98XXXXXXXX"
              value={form.phone || ""}
              onChange={(v) => setForm({ ...form, phone: v })}
              required
            />
          </Field>
          <Field label="Branch">
            <Select
              value={form.branchId || ""}
              onChange={(e) => setForm({ ...form, branchId: e.target.value })}
            >
              <option value="">No branch</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Department">
            <Select
              value={form.departmentId || ""}
              onChange={(e) => setForm({ ...form, departmentId: e.target.value })}
            >
              <option value="">No department</option>
              {depts.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Shift">
            <Select
              value={form.shiftId || ""}
              onChange={(e) => setForm({ ...form, shiftId: e.target.value })}
            >
              <option value="">No shift</option>
              {shifts.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Work location" className="sm:col-span-2">
            <Select
              value={form.workLocationId || ""}
              onChange={(e) => setForm({ ...form, workLocationId: e.target.value })}
            >
              <option value="">No work location</option>
              {locs.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </Select>
          </Field>
          <div className="sm:col-span-2">
            <Button type="submit" disabled={saving}>
              {saving ? "Adding…" : "Add employee"}
            </Button>
          </div>
        </form>
      </Card>

      <div className="mb-4 flex flex-wrap gap-2">
        <Input
          placeholder="Search name, code or phone"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="max-w-xs"
        />
        <Select value={branch} onChange={(e) => setBranch(e.target.value)} className="max-w-[12rem]">
          <option value="">All branches</option>
          {branches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </Select>
        <Select value={dept} onChange={(e) => setDept(e.target.value)} className="max-w-[12rem]">
          <option value="">All departments</option>
          {depts.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </Select>
        <Select value={shift} onChange={(e) => setShift(e.target.value)} className="max-w-[12rem]">
          <option value="">All shifts</option>
          {shifts.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </Select>
        <Select value={status} onChange={(e) => setStatus(e.target.value)} className="max-w-[10rem]">
          <option value="">Any status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </Select>
        <span className="self-center text-sm text-slate-500">{rows.length} people</span>
        {filtered && (
          <Button
            variant="ghost"
            size="sm"
            type="button"
            className="self-center"
            onClick={() => {
              setQ("");
              setBranch("");
              setDept("");
              setShift("");
              setStatus("");
            }}
          >
            Clear filters
          </Button>
        )}
      </div>

      {!emps && <Loading />}
      {emps && (
        <Table
          head={["Code", "Name", "Phone", "Branch", "Shift", "Work location", "Status"]}
        >
          {rows.map((e) => (
            <RowLink key={e.id} href={`/admin/employees/${e.id}`}>
              <Td className="font-mono text-xs">{e.employee_code}</Td>
              <Td>
                <Link
                  href={`/admin/employees/${e.id}`}
                  onClick={(ev) => ev.stopPropagation()}
                  className="font-medium text-slate-900 hover:text-indigo-600"
                >
                  {e.full_name}
                </Link>
              </Td>
              <Td className="tabular-nums">{e.phone}</Td>
              <Td>{e.branch_name ?? "—"}</Td>
              <Td>{e.shift_name ?? "—"}</Td>
              <Td>{e.work_location_name ?? "—"}</Td>
              <Td>
                <Badge tone={statusTone(e.employment_status)}>{e.employment_status}</Badge>
              </Td>
            </RowLink>
          ))}
          {rows.length === 0 && (
            <tr>
              <td colSpan={7}>
                <Empty>
                  {filtered ? (
                    <>
                      No people match these filters.{" "}
                      <TextLink href="/admin/employees">Show all</TextLink>
                    </>
                  ) : (
                    "No employees yet. Add the first one above."
                  )}
                </Empty>
              </td>
            </tr>
          )}
        </Table>
      )}
      <p className="mt-3 text-xs text-slate-500">
        Click a row to see the person&apos;s punches and correction requests.
      </p>
    </div>
  );
}

export default function EmployeesPage() {
  return (
    <Suspense fallback={<Loading />}>
      <EmployeesPageContent />
    </Suspense>
  );
}
