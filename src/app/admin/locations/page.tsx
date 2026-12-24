"use client";
import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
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
  Select,
  Table,
  Td,
  TextLink,
} from "@/components/ui";
import RowLink from "@/components/RowLink";

function LocationsPageContent() {
  const search = useSearchParams();
  const branchFilter = search.get("branch") || "";
  const [locs, setLocs] = useState<any[] | null>(null);
  const [branches, setBranches] = useState<any[]>([]);
  const [form, setForm] = useState<any>({ type: "office", radius: 100 });
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const load = () => {
    fetch("/api/locations")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => setLocs(d.locations || []))
      .catch(() => setErr("Could not load work locations."));
    fetch("/api/branches").then((r) => r.json()).then((d) => setBranches(d.branches || []));
  };

  useEffect(() => {
    load();
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setMsg(null);
    const res = await fetch("/api/locations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const d = await res.json();
    if (!res.ok) {
      setErr(d.error || "Could not add the work location.");
      return;
    }
    setMsg("Work location added.");
    setForm({ type: "office", radius: 100 });
    load();
  };

  const rows = useMemo(
    () => (locs || []).filter((l) => !branchFilter || l.branch_id === branchFilter),
    [locs, branchFilter]
  );
  const branch = branches.find((b) => b.id === branchFilter);

  return (
    <div>
      <PageHeader
        title="Work locations"
        subtitle={
          branchFilter
            ? `Locations of ${branch?.name ?? "this branch"}. A punch is accepted only inside the radius around these points.`
            : "A punch is accepted only inside the radius around these points."
        }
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
      {branchFilter && (
        <p className="mb-3 text-sm text-slate-600">
          Filtered by branch. <TextLink href="/admin/locations">Show all locations</TextLink>
        </p>
      )}

      <Card className="mb-6">
        <SectionTitle>Add a work location</SectionTitle>
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
          <Field label="Name">
            <Input
              placeholder="Dipnagar gate"
              value={form.name || ""}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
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
          <Field label="Type">
            <Select
              value={form.type || "office"}
              onChange={(e) => setForm({ ...form, type: e.target.value })}
            >
              <option value="office">Office</option>
              <option value="shop">Shop</option>
              <option value="site">Site</option>
            </Select>
          </Field>
          <Field label="Allowed radius (metres)" hint="A common value is 100 metres.">
            <Input
              type="number"
              min="5"
              value={form.radius ?? 100}
              onChange={(e) => setForm({ ...form, radius: e.target.value })}
            />
          </Field>
          <Field label="Latitude">
            <Input
              inputMode="decimal"
              placeholder="27.7172"
              value={form.latitude || ""}
              onChange={(e) => setForm({ ...form, latitude: e.target.value })}
              required
            />
          </Field>
          <Field label="Longitude">
            <Input
              inputMode="decimal"
              placeholder="85.3240"
              value={form.longitude || ""}
              onChange={(e) => setForm({ ...form, longitude: e.target.value })}
              required
            />
          </Field>
          <div className="sm:col-span-2">
            <Button type="submit">Add work location</Button>
          </div>
        </form>
      </Card>

      {!locs && <Loading />}
      {locs && (
        <Table
          head={["Name", "Branch", "Type", "Latitude, longitude", "Radius", "Kiosks", "People"]}
        >
          {rows.map((l) => (
            <RowLink key={l.id} href={`/admin/kiosks?location=${l.id}`}>
              <Td>
                <Link
                  href={`/admin/kiosks?location=${l.id}`}
                  onClick={(e) => e.stopPropagation()}
                  className="font-medium text-slate-900 hover:text-indigo-600"
                >
                  {l.name}
                </Link>
              </Td>
              <Td>{l.branch_name ?? "—"}</Td>
              <Td className="capitalize">{l.type ?? "—"}</Td>
              <Td className="font-mono text-xs tabular-nums">
                {Number(l.latitude).toFixed(5)}, {Number(l.longitude).toFixed(5)}
              </Td>
              <Td className="tabular-nums">{l.geofence_radius_m} m</Td>
              <Td className="tabular-nums">
                <Link
                  href={`/admin/kiosks?location=${l.id}`}
                  onClick={(e) => e.stopPropagation()}
                  className="text-indigo-600 hover:underline"
                >
                  {l.kiosks ?? 0}
                </Link>
              </Td>
              <Td className="tabular-nums">
                <Link
                  href={`/admin/attendance?location=${l.id}`}
                  onClick={(e) => e.stopPropagation()}
                  className="text-indigo-600 hover:underline"
                >
                  {l.employees ?? 0}
                </Link>
              </Td>
            </RowLink>
          ))}
          {rows.length === 0 && (
            <tr>
              <td colSpan={7}>
                <Empty>
                  No work locations here.{" "}
                  {branchFilter && <TextLink href="/admin/locations">Show all</TextLink>}
                  {!branchFilter && "Add the first one above."}
                </Empty>
              </td>
            </tr>
          )}
        </Table>
      )}
      <p className="mt-3 text-xs text-slate-500">
        Click a row to open the kiosks at that place. The People number opens the punches there.
      </p>
    </div>
  );
}

export default function LocationsPage() {
  return (
    <Suspense fallback={<Loading />}>
      <LocationsPageContent />
    </Suspense>
  );
}
