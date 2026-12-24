"use client";
import AppShell from "@/components/AppShell";

const nav = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/attendance", label: "Attendance" },
  { href: "/admin/employees", label: "Employees" },
  { href: "/admin/locations", label: "Work locations" },
  { href: "/admin/branches", label: "Branches" },
  { href: "/admin/shifts", label: "Shifts" },
  { href: "/admin/kiosks", label: "Kiosks" },
  { href: "/admin/corrections", label: "Corrections" },
  { href: "/admin/reports", label: "Reports" },
  { href: "/admin/audit", label: "Audit log" },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell brand="Atten" brandSub="Admin console" nav={nav}>
      {children}
    </AppShell>
  );
}
