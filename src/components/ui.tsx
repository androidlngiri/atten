import React from "react";
import Link from "next/link";

/* ---------- layout ---------- */

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4 border-b border-slate-200/80 pb-5">
      <div className="min-w-0">
        <h1 className="font-display text-3xl leading-tight text-slate-900 sm:text-[2.15rem]">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-500">{subtitle}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Card({
  children,
  className = "",
  padded = true,
}: {
  children: React.ReactNode;
  className?: string;
  padded?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04),0_12px_28px_-24px_rgba(16,24,40,0.5)] ${
        padded ? "p-5" : ""
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="text-sm font-semibold text-slate-800">{children}</h2>;
}

export function StatCard({
  label,
  value,
  hint,
  tone = "indigo",
  href,
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
  tone?: "indigo" | "green" | "red" | "amber";
  /** When set, the whole card opens this page (drill-down). */
  href?: string;
}) {
  const tones: Record<string, { bar: string; text: string }> = {
    indigo: { bar: "bg-indigo-500", text: "text-indigo-500" },
    green: { bar: "bg-emerald-500", text: "text-emerald-500" },
    red: { bar: "bg-rose-500", text: "text-rose-500" },
    amber: { bar: "bg-amber-500", text: "text-amber-500" },
  };
  const t = tones[tone];
  const box = (
    <Card
      className={`relative overflow-hidden pt-6 ${
        href ? "transition group-hover:border-indigo-300 group-hover:shadow-lg" : ""
      }`}
    >
      <div className={`absolute inset-x-0 top-0 h-[3px] ${t.bar}`} />
      <div className="text-[0.8rem] font-medium leading-snug text-slate-500">{label}</div>
      <div className="mt-2 text-[2rem] font-semibold leading-none tracking-tight tabular-nums text-slate-900">
        {value}
      </div>
      <div className="mt-2 flex min-h-4 items-center gap-2">
        {hint && <span className="truncate text-xs text-slate-400">{hint}</span>}
        {href && (
          <span
            className={`ml-auto text-sm transition group-hover:translate-x-0.5 ${t.text} opacity-70 group-hover:opacity-100`}
            aria-hidden
          >
            →
          </span>
        )}
      </div>
    </Card>
  );
  if (!href) return box;
  return (
    <Link
      href={href}
      className="group block rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
      aria-label={`${label}: open details`}
    >
      {box}
    </Link>
  );
}

/** Links that act like tabs, for filters that live in the URL. */
export function FilterTabs({
  items,
  active,
}: {
  items: { label: string; href: string; count?: number }[];
  active?: string;
}) {
  return (
    <div className="mb-4 inline-flex max-w-full flex-wrap gap-1 rounded-full border border-slate-200/80 bg-white p-1 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
      {items.map((it) => {
        const on = it.href === active;
        return (
          <Link
            key={it.href}
            href={it.href}
            aria-current={on ? "page" : undefined}
            className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
              on
                ? "bg-slate-900 text-white shadow-sm"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            }`}
          >
            {it.label}
            {typeof it.count === "number" && (
              <span className={`ml-1.5 tabular-nums ${on ? "text-slate-300" : "text-slate-400"}`}>
                {it.count}
              </span>
            )}
          </Link>
        );
      })}
    </div>
  );
}

/* ---------- controls ---------- */

type BtnVariant = "primary" | "secondary" | "success" | "danger" | "ghost";

const btnBase =
  "inline-flex items-center justify-center gap-1.5 rounded-xl font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";
const btnSizes = { sm: "px-2.5 py-1.5 text-xs", md: "px-4 py-2 text-sm" };
const btnVariants: Record<BtnVariant, string> = {
  primary: "bg-indigo-600 text-white shadow-sm hover:bg-indigo-500 active:bg-indigo-700",
  secondary: "border border-slate-300 bg-white text-slate-700 shadow-sm hover:bg-slate-50",
  success: "bg-emerald-600 text-white shadow-sm hover:bg-emerald-500 active:bg-emerald-700",
  danger: "bg-rose-600 text-white shadow-sm hover:bg-rose-500 active:bg-rose-700",
  ghost: "text-slate-600 hover:bg-slate-100",
};

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: BtnVariant;
  size?: "sm" | "md";
}) {
  return (
    <button
      className={`${btnBase} ${btnSizes[size]} ${btnVariants[variant]} ${className}`}
      {...props}
    />
  );
}

/** A link that looks like a button, so pages do not repeat button classes. */
export function ButtonLink({
  href,
  children,
  variant = "primary",
  size = "md",
  className = "",
}: {
  href: string;
  children: React.ReactNode;
  variant?: BtnVariant;
  size?: "sm" | "md";
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={`${btnBase} ${btnSizes[size]} ${btnVariants[variant]} ${className}`}
    >
      {children}
    </Link>
  );
}

export function Field({
  label,
  hint,
  children,
  className = "",
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-sm font-medium text-slate-700">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs leading-relaxed text-slate-400">{hint}</span>}
    </label>
  );
}

const inputCls =
  "w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 shadow-sm transition-colors hover:border-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20";

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  const { className = "", ...rest } = props;
  return <input className={`${inputCls} ${className}`} {...rest} />;
}

/**
 * Nepali mobile number. The country code is fixed, so people type 10 digits.
 * Parent state keeps the national digits; add COUNTRY_CODE when sending.
 */
export function PhoneInput({
  value,
  onChange,
  id,
  className = "",
  ...rest
}: {
  id?: string;
  value: string;
  onChange: (nationalDigits: string) => void;
  className?: string;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange">) {
  return (
    <div className={`flex items-stretch ${className}`}>
      <span className="flex select-none items-center rounded-l-xl border border-r-0 border-slate-300 bg-slate-50 px-3 text-sm text-slate-600">
        +977
      </span>
      <input
        id={id}
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        maxLength={10}
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 10))}
        className={`${inputCls} rounded-l-none`}
        {...rest}
      />
    </div>
  );
}

export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  const { className = "", ...rest } = props;
  return <select className={`${inputCls} ${className}`} {...rest} />;
}

/* ---------- feedback ---------- */

export function Alert({
  tone = "error",
  children,
}: {
  tone?: "error" | "success" | "info";
  children: React.ReactNode;
}) {
  const tones = {
    error: "border-rose-200 bg-rose-50 text-rose-700",
    success: "border-emerald-200 bg-emerald-50 text-emerald-700",
    info: "border-indigo-200 bg-indigo-50 text-indigo-700",
  };
  return <div className={`rounded-xl border px-4 py-3 text-sm ${tones[tone]}`}>{children}</div>;
}

export function Badge({
  tone = "slate",
  children,
}: {
  tone?: "slate" | "green" | "red" | "amber" | "indigo";
  children: React.ReactNode;
}) {
  const tones = {
    slate: "bg-slate-100 text-slate-700 ring-slate-200",
    green: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    red: "bg-rose-50 text-rose-700 ring-rose-200",
    amber: "bg-amber-50 text-amber-800 ring-amber-200",
    indigo: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

export function statusTone(status: string): "slate" | "green" | "red" | "amber" | "indigo" {
  const s = (status || "").toLowerCase();
  if (["accepted", "approved", "active", "valid", "in"].includes(s)) return "green";
  if (["rejected", "rejected", "revoked", "failed", "out", "suspended"].includes(s)) return "red";
  if (["pending", "late", "flagged"].includes(s)) return "amber";
  return "slate";
}

export function Table({
  head,
  children,
}: {
  head: string[];
  children: React.ReactNode;
}) {
  return (
    <Card padded={false} className="overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200/80 bg-slate-50/70 text-left">
              {head.map((h) => (
                <th
                  key={h}
                  className="whitespace-nowrap px-4 py-3 text-xs font-semibold text-slate-500"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">{children}</tbody>
        </table>
      </div>
      <div className="border-t border-slate-100 px-4 py-2 text-xs text-slate-400 sm:hidden">
        Swipe the table sideways to see all columns.
      </div>
    </Card>
  );
}

export function Td({
  children,
  className = "",
  ...rest
}: React.TdHTMLAttributes<HTMLTableCellElement>) {
  const { ...props } = rest;
  return (
    <td className={`whitespace-nowrap px-4 py-3.5 text-slate-700 ${className}`} {...props}>
      {children}
    </td>
  );
}

export function TextLink({
  href,
  children,
  className = "",
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={`font-medium text-indigo-600 underline-offset-2 hover:text-indigo-500 hover:underline ${className}`}
    >
      {children}
    </Link>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return (
    <div className="px-4 py-12 text-center text-sm leading-relaxed text-slate-500">{children}</div>
  );
}

export function Loading({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="flex items-center gap-2.5 py-10 text-sm text-slate-500">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-200 border-t-indigo-500" />
      {label}
    </div>
  );
}

/* ---------- formatting ---------- */

const TZ = "Asia/Kathmandu";

export function fmtDateTime(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-GB", {
    timeZone: TZ,
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

export function fmtTime(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleTimeString("en-GB", {
    timeZone: TZ,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}
