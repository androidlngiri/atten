"use client";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Alert,
  Badge,
  Button,
  Card,
  Empty,
  Field,
  FilterTabs,
  Input,
  PhoneInput,
  Loading,
  PageHeader,
  SectionTitle,
  StatCard,
  Table,
  Td,
  fmtDateTime,
  statusTone,
} from "@/components/ui";

type Tenant = {
  id: string;
  display_name: string;
  legal_name: string;
  slug: string;
  status: string;
  created_at: string;
  employees: number;
  members: number;
  punches: number;
  last_punch: string | null;
};

type Form = { displayName?: string; slug?: string; adminName?: string; adminPhone?: string };

function SuperAdminContent() {
  const router = useRouter();
  const search = useSearchParams();
  const statusFilter = search.get("status") === "active" || search.get("status") === "suspended" ? search.get("status")! : "all";
  const [items, setItems] = useState<Tenant[] | null>(null);
  const [form, setForm] = useState<Form>({});
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = () =>
    fetch("/api/superadmin/tenants")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => setItems(d.tenants || []))
      .catch(() => setErr("Could not load organizations."));

  useEffect(() => {
    load();
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setMsg(null);
    const res = await fetch("/api/superadmin/tenants", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const d = await res.json();
    if (!res.ok) {
      setErr(d.error || "Could not create the organization.");
      return;
    }
    setMsg(`Organization created. The admin signs in with ${d.adminPhone}.`);
    setForm({});
    load();
  };

  const setStatus = async (id: string, status: "active" | "suspended") => {
    setErr(null);
    setMsg(null);
    setBusy(id);
    const res = await fetch(`/api/superadmin/tenants/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    setBusy(null);
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      setErr(d.error || "Could not change the status.");
      return;
    }
    load();
  };

  const open = async (id: string) => {
    setErr(null);
    setBusy(id);
    const res = await fetch("/api/superadmin/switch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tenantId: id }),
    });
    setBusy(null);
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      setErr(d.error || "Could not open the organization.");
      return;
    }
    router.push("/admin");
  };

  const total = items?.length ?? 0;
  const active = items?.filter((t) => t.status === "active").length ?? 0;
  const people = items?.reduce((sum, t) => sum + t.employees, 0) ?? 0;
  const punches = items?.reduce((sum, t) => sum + t.punches, 0) ?? 0;

  return (
    <div>
      <PageHeader
        title="Organizations"
        subtitle="Every company on Atten. Open one to work inside it, or suspend it to block all logins."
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

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Organizations"
          value={total}
          tone="indigo"
          hint="See every organization"
          href="/superadmin"
        />
        <StatCard
          label="Active"
          value={active}
          tone="green"
          hint="See active organizations"
          href="/superadmin?status=active"
        />
        <StatCard label="Employees" value={people} tone="amber" />
        <StatCard label="Punches" value={punches} tone="indigo" />
      </div>

      <Card className="mb-6">
        <SectionTitle>Add an organization</SectionTitle>
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
          <Field label="Organization name">
            <Input
              placeholder="Sagarmatha Traders"
              value={form.displayName || ""}
              onChange={(e) => setForm({ ...form, displayName: e.target.value })}
              required
            />
          </Field>
          <Field label="Short name" hint="Letters, numbers and dashes. Must be unique.">
            <Input
              placeholder="sagarmatha"
              value={form.slug || ""}
              onChange={(e) => setForm({ ...form, slug: e.target.value })}
              required
            />
          </Field>
          <Field label="Admin name">
            <Input
              placeholder="Sita Sharma"
              value={form.adminName || ""}
              onChange={(e) => setForm({ ...form, adminName: e.target.value })}
            />
          </Field>
          <Field label="Admin mobile" hint="This number signs in as the first admin. Type 10 digits.">
            <PhoneInput
              placeholder="98XXXXXXXX"
              value={form.adminPhone || ""}
              onChange={(v) => setForm({ ...form, adminPhone: v })}
              required
            />
          </Field>
          <div className="sm:col-span-2">
            <Button type="submit">Create organization</Button>
          </div>
        </form>
      </Card>

      {!items && <Loading />}
      {items && (
        <FilterTabs
          active={statusFilter === "all" ? "/superadmin" : `/superadmin?status=${statusFilter}`}
          items={[
            { label: "All", href: "/superadmin", count: total },
            { label: "Active", href: "/superadmin?status=active", count: active },
            {
              label: "Suspended",
              href: "/superadmin?status=suspended",
              count: items.filter((t) => t.status !== "active").length,
            },
          ]}
        />
      )}
      {items && (
        <Table head={["Organization", "Status", "Employees", "Punches", "Last punch", ""]}>
          {items
            .filter((t) =>
              statusFilter === "all" ? true : statusFilter === "active" ? t.status === "active" : t.status !== "active"
            )
            .map((t) => (
            <tr key={t.id} className="hover:bg-slate-50">
              <Td>
                <div className="font-medium text-slate-900">{t.display_name}</div>
                <div className="text-xs text-slate-500">
                  {t.slug} · {t.members} {t.members === 1 ? "member" : "members"}
                </div>
              </Td>
              <Td>
                <Badge tone={statusTone(t.status)}>{t.status}</Badge>
              </Td>
              <Td className="tabular-nums">{t.employees}</Td>
              <Td className="tabular-nums">{t.punches}</Td>
              <Td className="whitespace-nowrap text-xs">
                {t.last_punch ? fmtDateTime(t.last_punch) : "No punches"}
              </Td>
              <Td>
                <div className="flex flex-wrap justify-end gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => open(t.id)}
                    disabled={busy === t.id || t.status !== "active"}
                  >
                    Open
                  </Button>
                  {t.status === "active" ? (
                    <Button type="button" variant="ghost" onClick={() => setStatus(t.id, "suspended")} disabled={busy === t.id}>
                      Suspend
                    </Button>
                  ) : (
                    <Button type="button" variant="secondary" onClick={() => setStatus(t.id, "active")} disabled={busy === t.id}>
                      Reactivate
                    </Button>
                  )}
                </div>
              </Td>
            </tr>
          ))}
          {items.length === 0 && (
            <tr>
              <td colSpan={6}>
                <Empty>No organizations yet.</Empty>
              </td>
            </tr>
          )}
        </Table>
      )}

      <p className="mt-4 text-xs text-slate-500">
        A suspended organization cannot sign in. Its records stay in the database.
      </p>
    </div>
  );
}

export default function SuperAdminPage() {
  return (
    <Suspense fallback={<Loading />}>
      <SuperAdminContent />
    </Suspense>
  );
}
