"use client";
import { useEffect, useState } from "react";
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
  Select,
  Table,
  Td,
  statusTone,
} from "@/components/ui";

export default function EmployeeCorrectionsPage() {
  const [items, setItems] = useState<any[] | null>(null);
  const [form, setForm] = useState<any>({ eventType: "IN" });
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = () =>
    fetch("/api/corrections")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => setItems(d.requests || []))
      .catch(() => setErr("Could not load your requests."));

  useEffect(() => {
    load();
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setMsg(null);
    setSaving(true);
    try {
      const res = await fetch("/api/corrections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const d = await res.json();
      if (!res.ok) {
        setErr(d.error || "Could not send the request.");
        return;
      }
      setMsg("Request sent. Your admin will review it.");
      setForm({ eventType: "IN" });
      load();
    } catch {
      setErr("Network error. Check the server.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Correction requests"
        subtitle="Forgot to punch, or punched at the wrong time? Ask your admin to fix it."
      />

      {err && <div className="mb-4"><Alert>{err}</Alert></div>}
      {msg && <div className="mb-4"><Alert tone="success">{msg}</Alert></div>}

      <Card className="mb-6">
        <SectionTitle>New request</SectionTitle>
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
          <Field label="Date to correct">
            <Input
              type="date"
              value={form.targetDate || ""}
              onChange={(e) => setForm({ ...form, targetDate: e.target.value })}
              required
            />
          </Field>
          <Field label="Punch type">
            <Select
              value={form.eventType || "IN"}
              onChange={(e) => setForm({ ...form, eventType: e.target.value })}
            >
              <option value="IN">IN</option>
              <option value="OUT">OUT</option>
            </Select>
          </Field>
          <Field label="Correct time">
            <Input
              type="time"
              value={form.requestedTime || ""}
              onChange={(e) => setForm({ ...form, requestedTime: e.target.value })}
              required
            />
          </Field>
          <Field label="Reason">
            <Input
              placeholder="Forgot my phone"
              value={form.reason || ""}
              onChange={(e) => setForm({ ...form, reason: e.target.value })}
              required
            />
          </Field>
          <div className="sm:col-span-2">
            <Button type="submit" disabled={saving}>
              {saving ? "Sending…" : "Send request"}
            </Button>
          </div>
        </form>
      </Card>

      {!items && <Loading />}
      {items && (
        <Table head={["Date", "Type", "Time", "Reason", "Status"]}>
          {items.map((r) => (
            <tr key={r.id} className="hover:bg-slate-50">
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
            </tr>
          ))}
          {items.length === 0 && (
            <tr>
              <td colSpan={5}>
                <Empty>No requests yet.</Empty>
              </td>
            </tr>
          )}
        </Table>
      )}
    </div>
  );
}
