"use client";
import AppShell from "@/components/AppShell";

const nav = [
  { href: "/employee", label: "Dashboard" },
  { href: "/employee/scan", label: "Punch in / out" },
  { href: "/employee/history", label: "My history" },
  { href: "/employee/corrections", label: "Corrections" },
];

export default function EmployeeLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell brand="Atten" brandSub="Employee" nav={nav}>
      {children}
    </AppShell>
  );
}
