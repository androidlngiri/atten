"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import RowLink from "@/components/RowLink";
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
  SectionTitle,
  Table,
  Td,
} from "@/components/ui";

const blank = { grace: 10, lateAfter: 15, earlyDeparture: 15 };

export default function ShiftsPage() {
  const [items, setItems] = useState<any[] | null>(null);
  const [form, setForm] = useState<any>(blank);
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const load = () =>
    fetch("/api/shifts")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => setItems(d.shifts || []))
      .catch(() => setErr("Could not load shifts."));

  useEffect(() => {
    load();
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setMsg(null);
    const res = await fetch("/api/shifts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.name,
        startTime: form.startTime,
        endTime: form.endTime,
        grace: form.grace,
        lateAfter: form.lateAfter,
        earlyDeparture: form.earlyDeparture,
        overnight: form.overnight,
      }),
    });
    const d = await res.json();
    if (!res.ok) {
      setErr(d.error || "Could not add the shift.");
      return;
    }
    setMsg("Shift added.");
    setForm(blank);
    load();
  };

  return (
    <div>
      <PageHeader title="Shifts" subtitle="Work hours and the late rules for each shift." />

      {err && <div className="mb-4"><Alert>{err}</Alert></div>}
      {msg && <div className="mb-4"><Alert tone="success">{msg}</Alert></div>}

      <Card className="mb-6">
        <SectionTitle>Add a shift</SectionTitle>
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
          <Field label="Name">
            <Input
              placeholder="Morning"
              value={form.name || ""}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </Field>
          <Field label="Overnight shift">
            <label className="flex h-[38px] items-center gap-2 rounded-lg border border-slate-300 px-3 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={!!form.overnight}
                onChange={(e) => setForm({ ...form, overnight: e.target.checked })}
              />
              Ends the next day
            </label>
          </Field>
          <Field label="Start time">
            <Input
              type="time"
              value={form.startTime || ""}
              onChange={(e) => setForm({ ...form, startTime: e.target.value })}
              required
            />
          </Field>
          <Field label="End time">
            <Input
              type="time"
              value={form.endTime || ""}
              onChange={(e) => setForm({ ...form, endTime: e.target.value })}
              required
            />
          </Field>
          <Field label="Grace (minutes)">
            <Input
              type="number"
              min="0"
              value={form.grace}
              onChange={(e) => setForm({ ...form, grace: e.target.value })}
            />
          </Field>
          <Field label="Mark late after (minutes)">
            <Input
              type="number"
              min="0"
              value={form.lateAfter}
              onChange={(e) => setForm({ ...form, lateAfter: e.target.value })}
            />
          </Field>
          <div className="sm:col-span-2">
            <Button type="submit">Add shift</Button>
          </div>
        </form>
      </Card>

      {!items && <Loading />}
      {items && (
        <>
          <Table head={["Name", "Start", "End", "Type", "People"]}>
            {items.map((s) => (
              <RowLink key={s.id} href={`/admin/employees?shift=${s.id}`}>
                <Td>
                  <Link
                    href={`/admin/employees?shift=${s.id}`}
                    onClick={(e) => e.stopPropagation()}
                    className="font-medium text-slate-900 hover:text-indigo-600"
                  >
                    {s.name}
                  </Link>
                </Td>
                <Td className="tabular-nums">{s.start_time}</Td>
                <Td className="tabular-nums">{s.end_time}</Td>
                <Td>
                  <Badge tone={s.overnight ? "amber" : "slate"}>
                    {s.overnight ? "Overnight" : "Same day"}
                  </Badge>
                </Td>
                <Td className="tabular-nums">
                  <Link
                    href={`/admin/employees?shift=${s.id}`}
                    onClick={(e) => e.stopPropagation()}
                    className="text-indigo-600 hover:underline"
                  >
                    {s.employees ?? 0}
                  </Link>
                </Td>
              </RowLink>
            ))}
            {items.length === 0 && (
              <tr>
                <td colSpan={5}>
                  <Empty>No shifts yet. Add the first one above.</Empty>
                </td>
              </tr>
            )}
          </Table>
          <p className="mt-3 text-xs text-slate-500">
            Click a shift to see the people who work it.
          </p>
        </>
      )}
    </div>
  );
}
