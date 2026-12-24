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
  SectionTitle,
  Select,
  Table,
  Td,
  TextLink,
  fmtDateTime,
  statusTone,
} from "@/components/ui";

function KiosksPageContent() {
  const search = useSearchParams();
  const locationFilter = search.get("location") || "";
  const [items, setItems] = useState<any[] | null>(null);
  const [locs, setLocs] = useState<any[]>([]);
  const [form, setForm] = useState<any>({});
  const [created, setCreated] = useState<any>(null);
  const [err, setErr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [opening, setOpening] = useState<string | null>(null);

  const load = () => {
    fetch("/api/kiosks")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => setItems(d.kiosks || []))
      .catch(() => setErr("Could not load kiosks."));
    fetch("/api/locations").then((r) => r.json()).then((d) => setLocs(d.locations || []));
  };

  useEffect(() => {
    load();
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setCopied(false);
    const res = await fetch("/api/kiosks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const d = await res.json();
    if (!res.ok) {
      setErr(d.error || "Could not create the kiosk.");
      return;
    }
    setCreated(d);
    setForm({});
    load();
  };

  const link = (k: any) =>
    `${typeof window !== "undefined" ? window.location.origin : ""}/kiosk/qr?kioskId=${k.id}&credential=${k.credential}`;

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const openDisplay = async (id: string) => {
    setErr(null);
    setOpening(id);
    try {
      const res = await fetch(`/api/kiosks/${id}`);
      const d = await res.json();
      if (!res.ok) {
        setErr(d.error || "Could not open the kiosk display.");
        return;
      }
      window.open(link(d.kiosk), "_blank", "noreferrer");
    } finally {
      setOpening(null);
    }
  };

  const rows = useMemo(
    () => (items || []).filter((k) => !locationFilter || k.work_location_id === locationFilter),
    [items, locationFilter]
  );
  const place = locs.find((l) => l.id === locationFilter);

  return (
    <div>
      <PageHeader
        title="Kiosks"
        subtitle={
          locationFilter
            ? `Kiosk screens at ${place?.name ?? "this work location"}.`
            : "A kiosk is a screen at a work location. It shows the QR code that people scan."
        }
      />

      {err && (
        <div className="mb-4">
          <Alert>{err}</Alert>
        </div>
      )}
      {locationFilter && (
        <p className="mb-3 text-sm text-slate-600">
          Filtered by location. <TextLink href="/admin/kiosks">Show all kiosks</TextLink>
        </p>
      )}

      {created && (
        <Card className="mb-6 border-emerald-200 bg-emerald-50/50">
          <SectionTitle>Kiosk created</SectionTitle>
          <p className="text-sm text-slate-700">
            Copy this pairing link now. It is shown only once. You can open it again from the table.
          </p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <Input readOnly value={link(created)} className="font-mono text-xs" />
            <Button variant="secondary" onClick={() => copy(link(created))} className="shrink-0">
              {copied ? "Copied" : "Copy link"}
            </Button>
          </div>
          <div className="mt-3">
            <a
              href={`/kiosk/qr?kioskId=${created.id}&credential=${created.credential}`}
              target="_blank"
              rel="noreferrer"
              className="text-sm font-medium text-indigo-600 hover:text-indigo-500"
            >
              Open the kiosk display →
            </a>
          </div>
        </Card>
      )}

      <Card className="mb-6">
        <SectionTitle>Create a kiosk</SectionTitle>
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
          <Field label="Device name">
            <Input
              placeholder="Entrance display"
              value={form.deviceName || ""}
              onChange={(e) => setForm({ ...form, deviceName: e.target.value })}
              required
            />
          </Field>
          <Field label="Work location">
            <Select
              value={form.workLocationId || ""}
              onChange={(e) => setForm({ ...form, workLocationId: e.target.value })}
              required
            >
              <option value="">Choose a location</option>
              {locs.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </Select>
          </Field>
          <div className="sm:col-span-2">
            <Button type="submit">Create kiosk</Button>
          </div>
        </form>
      </Card>

      {!items && <Loading />}
      {items && (
        <Table head={["Device", "Work location", "Status", "Last seen", "Display"]}>
          {rows.map((k) => (
            <tr key={k.id} className="hover:bg-slate-50">
              <Td className="font-medium text-slate-900">{k.device_name}</Td>
              <Td>
                {k.work_location_id ? (
                  <Link
                    href={`/admin/attendance?location=${k.work_location_id}`}
                    className="text-slate-700 hover:text-indigo-600 hover:underline"
                  >
                    {k.location_name ?? k.work_location_id}
                  </Link>
                ) : (
                  "—"
                )}
              </Td>
              <Td>
                <Badge tone={statusTone(k.status)}>{k.status ?? "—"}</Badge>
              </Td>
              <Td className="tabular-nums">{fmtDateTime(k.last_seen_at)}</Td>
              <Td>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={opening === k.id}
                  onClick={() => openDisplay(k.id)}
                >
                  {opening === k.id ? "Opening…" : "Open display"}
                </Button>
              </Td>
            </tr>
          ))}
          {rows.length === 0 && (
            <tr>
              <td colSpan={5}>
                <Empty>
                  No kiosks here.{" "}
                  {locationFilter ? (
                    <TextLink href="/admin/kiosks">Show all kiosks</TextLink>
                  ) : (
                    "Create the first one above."
                  )}
                </Empty>
              </td>
            </tr>
          )}
        </Table>
      )}
      <p className="mt-3 text-xs text-slate-500">
        The work location link shows every punch recorded at that place.
      </p>
    </div>
  );
}

export default function KiosksPage() {
  return (
    <Suspense fallback={<Loading />}>
      <KiosksPageContent />
    </Suspense>
  );
}
