"use client";
import { useState } from "react";
import { Button, Card, Field, Input, PageHeader, SectionTitle } from "@/components/ui";

export default function ReportsPage() {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const params = new URLSearchParams();
  if (from) params.set("from", from);
  if (to) params.set("to", to);
  const href = `/api/export/attendance${params.toString() ? `?${params}` : ""}`;

  return (
    <div>
      <PageHeader title="Reports" subtitle="Download attendance as a CSV file. Open it in Excel." />

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <SectionTitle>Export a date range</SectionTitle>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="From date">
              <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
            </Field>
            <Field label="To date">
              <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
            </Field>
          </div>
          <div className="mt-4">
            <a href={href} download>
              <Button>Download CSV</Button>
            </a>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            Leave the dates empty to export all records. Dates use Nepal time.
          </p>
        </Card>

        <Card>
          <SectionTitle>What the file holds</SectionTitle>
          <ul className="mt-2 space-y-2 text-sm text-slate-600">
            {[
              "Employee code and full name",
              "Punch type (IN or OUT)",
              "Server time in Nepal time",
              "Work location and validation status",
            ].map((t) => (
              <li key={t} className="flex gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-400" />
                {t}
              </li>
            ))}
          </ul>
          <a
            href="/admin/attendance"
            className="mt-4 inline-block text-sm font-medium text-indigo-600 hover:text-indigo-500"
          >
            See the same data on screen →
          </a>
        </Card>
      </div>
    </div>
  );
}
