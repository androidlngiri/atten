"use client";
import AppShell from "@/components/AppShell";

const nav = [{ href: "/superadmin", label: "Organizations" }];

export default function SuperAdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell brand="Atten" brandSub="Platform admin" nav={nav} requireSuperAdmin>
      {children}
    </AppShell>
  );
}
