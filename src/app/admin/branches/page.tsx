"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Alert,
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
  TextLink,
} from "@/components/ui";
import RowLink from "@/components/RowLink";

export default function BranchesPage() {
  const [items, setItems] = useState<any[] | null>(null);
  const [form, setForm] = useState<any>({});
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const load = () =>
    fetch("/api/branches")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => setItems(d.branches || []))
      .catch(() => setErr("Could not load branches."));

  useEffect(() => {
    load();
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setMsg(null);
    const res = await fetch("/api/branches", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const d = await res.json();
    if (!res.ok) {
      setErr(d.error || "Could not add the branch.");
      return;
    }
    setMsg("Branch added.");
    setForm({});
    load();
  };

  const people = (items || []).reduce((n, b) => n + (b.employees || 0), 0);
  const places = (items || []).reduce((n, b) => n + (b.locations || 0), 0);

  return (
    <div>
      <PageHeader
        title="Branches"
        subtitle={`An office or shop. ${items?.length ?? 0} branches hold ${people} people and ${places} work locations. Click a row to see its people.`}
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
        <SectionTitle>Add a branch</SectionTitle>
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
          <Field label="Name">
            <Input
              placeholder="Dipnagar office"
              value={form.name || ""}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </Field>
          <Field label="Code">
            <Input
              placeholder="DIP"
              value={form.code || ""}
              onChange={(e) => setForm({ ...form, code: e.target.value })}
              required
            />
          </Field>
          <Field label="Address" className="sm:col-span-2">
            <Input
              placeholder="Street, city"
              value={form.address || ""}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </Field>
          <div className="sm:col-span-2">
            <Button type="submit">Add branch</Button>
          </div>
        </form>
      </Card>

      {!items && <Loading />}
      {items && (
        <Table head={["Code", "Name", "Address", "People", "Locations"]}>
          {items.map((b) => (
            <RowLink key={b.id} href={`/admin/employees?branch=${b.id}`}>
              <Td className="font-mono text-xs">{b.code}</Td>
              <Td>
                <Link
                  href={`/admin/employees?branch=${b.id}`}
                  onClick={(e) => e.stopPropagation()}
                  className="font-medium text-slate-900 hover:text-indigo-600"
                >
                  {b.name}
                </Link>
              </Td>
              <Td>{b.address ?? "—"}</Td>
              <Td className="tabular-nums">
                <Link
                  href={`/admin/employees?branch=${b.id}`}
                  onClick={(e) => e.stopPropagation()}
                  className="text-indigo-600 hover:underline"
                >
                  {b.employees ?? 0}
                </Link>
              </Td>
              <Td className="tabular-nums">
                <Link
                  href={`/admin/locations?branch=${b.id}`}
                  onClick={(e) => e.stopPropagation()}
                  className="text-indigo-600 hover:underline"
                >
                  {b.locations ?? 0}
                </Link>
              </Td>
            </RowLink>
          ))}
          {items.length === 0 && (
            <tr>
              <td colSpan={5}>
                <Empty>
                  No branches yet. Add the first one above, then add a{" "}
                  <TextLink href="/admin/locations">work location</TextLink>.
                </Empty>
              </td>
            </tr>
          )}
        </Table>
      )}
    </div>
  );
}
