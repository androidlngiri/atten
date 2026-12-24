"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

export type NavItem = { href: string; label: string };

/** Simple line icons, one per page. Unknown pages get a dot. */
const ICONS: Record<string, React.ReactNode> = {
  "/admin": (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </>
  ),
  "/admin/attendance": (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.5V12l3 2" strokeLinecap="round" />
    </>
  ),
  "/admin/employees": (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" strokeLinecap="round" />
      <path d="M16 5.5a3.5 3.5 0 0 1 0 6.8M18 20c0-2.2-.9-4.2-2.3-5.6" strokeLinecap="round" />
    </>
  ),
  "/admin/locations": (
    <>
      <path d="M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11Z" strokeLinejoin="round" />
      <circle cx="12" cy="10" r="2.5" />
    </>
  ),
  "/admin/branches": (
    <>
      <rect x="4" y="8" width="7" height="12" rx="1.5" />
      <rect x="14" y="3" width="6" height="17" rx="1.5" />
      <path d="M7 12h1M7 16h1M17 7h1M17 11h1M17 15h1" strokeLinecap="round" />
    </>
  ),
  "/admin/shifts": (
    <>
      <rect x="3.5" y="5" width="17" height="15" rx="2.5" />
      <path d="M3.5 10h17M8 3v4M16 3v4" strokeLinecap="round" />
    </>
  ),
  "/admin/kiosks": (
    <>
      <rect x="3" y="4" width="18" height="12" rx="2" />
      <path d="M8 20h8M12 16v4" strokeLinecap="round" />
    </>
  ),
  "/admin/corrections": (
    <>
      <path d="M4 20h4l10-10a2.5 2.5 0 0 0-3.5-3.5L4 16.5V20Z" strokeLinejoin="round" />
      <path d="M13.5 6.5 17 10" strokeLinecap="round" />
    </>
  ),
  "/admin/reports": (
    <>
      <path d="M4 20V10M10 20V4M16 20v-6M22 20H2" strokeLinecap="round" />
    </>
  ),
  "/admin/audit": (
    <>
      <rect x="5" y="3" width="14" height="18" rx="2" />
      <path d="M9 8h6M9 12h6M9 16h3" strokeLinecap="round" />
    </>
  ),
  "/employee": (
    <>
      <path d="M4 11.5 12 4l8 7.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M6 10.5V20h12v-9.5" strokeLinecap="round" />
    </>
  ),
  "/employee/scan": (
    <>
      <rect x="3.5" y="3.5" width="6" height="6" rx="1" />
      <rect x="14.5" y="3.5" width="6" height="6" rx="1" />
      <rect x="3.5" y="14.5" width="6" height="6" rx="1" />
      <path d="M14.5 14.5h2v2h-2zM18.5 18.5h2v2h-2z" />
    </>
  ),
  "/employee/history": (
    <>
      <path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1" strokeLinecap="round" />
      <path d="M3.5 4.5V9H8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M12 8v4.5l3 1.8" strokeLinecap="round" />
    </>
  ),
  "/superadmin": (
    <>
      <path d="M12 3 3 7.5 12 12l9-4.5L12 3Z" strokeLinejoin="round" />
      <path d="m3 12.5 9 4.5 9-4.5M3 17l9 4.5 9-4.5" strokeLinejoin="round" />
    </>
  ),
};

function Icon({ href }: { href: string }) {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      aria-hidden
      className="shrink-0"
    >
      {ICONS[href] ?? <circle cx="12" cy="12" r="3" />}
    </svg>
  );
}

function NavList({
  items,
  active,
  onNavigate,
}: {
  items: NavItem[];
  active: string | null;
  onNavigate?: () => void;
}) {
  return (
    <ul className="space-y-0.5">
      {items.map((item) => {
        const on = !!active && active === item.href;
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              onClick={onNavigate}
              aria-current={on ? "page" : undefined}
              className={`relative flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm transition-colors ${
                on
                  ? "bg-white/10 font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
                  : "text-slate-400 hover:bg-white/5 hover:text-white"
              }`}
            >
              {on && <span className="absolute inset-y-2 left-0 w-[2px] rounded-full bg-indigo-400" />}
              <span className={on ? "text-indigo-300" : "text-slate-500"}>
                <Icon href={item.href} />
              </span>
              <span className="truncate">{item.label}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Reads the URL to mark the current page. Kept behind <Suspense> so the shell prerenders. */
function ActiveNav({ items, onNavigate }: { items: NavItem[]; onNavigate?: () => void }) {
  const pathname = usePathname();
  return <NavList items={items} active={pathname} onNavigate={onNavigate} />;
}

function OrgLink() {
  const pathname = usePathname();
  if (pathname === "/superadmin") return null;
  return (
    <Link
      href="/superadmin"
      className="mb-2 block rounded-xl px-3 py-2 text-sm text-slate-400 transition-colors hover:bg-white/5 hover:text-white"
    >
      ← All organizations
    </Link>
  );
}

export default function AppShell({
  brand,
  brandSub,
  nav,
  children,
  requireSuperAdmin = false,
}: {
  brand: string;
  brandSub: string;
  nav: NavItem[];
  children: React.ReactNode;
  requireSuperAdmin?: boolean;
}) {
  const router = useRouter();
  const [user, setUser] = useState<{ fullName?: string; role?: string } | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => {
        if (!d.user) router.push("/login");
        else if (requireSuperAdmin && d.user.role !== "super_admin") router.push("/admin");
        else setUser(d.user);
      })
      .catch(() => router.push("/login"));
  }, [router, requireSuperAdmin]);

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  };

  const sidebar = (onClose?: () => void) => (
    <div className="flex h-full flex-col bg-[#0b1220] text-slate-300">
      <div className="flex items-center gap-3 px-5 pb-4 pt-5">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-400 to-indigo-600 font-display text-xl text-white shadow-[0_6px_16px_-6px_rgba(79,70,229,0.9)] ring-1 ring-white/20">
          A
        </div>
        <div className="min-w-0 flex-1 leading-tight">
          <div className="font-display text-lg text-white">{brand}</div>
          <div className="truncate text-[11px] text-slate-400">{brandSub}</div>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            aria-label="Close menu"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
            </svg>
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-3 pb-4">
        <Suspense fallback={<NavList items={nav} active={null} onNavigate={onClose} />}>
          <ActiveNav items={nav} onNavigate={onClose} />
        </Suspense>
      </nav>

      <div className="border-t border-white/10 p-3">
        {user?.role === "super_admin" && (
          <Suspense fallback={null}>
            <OrgLink />
          </Suspense>
        )}
        <div className="mb-2 flex items-center gap-2.5 rounded-xl px-2 py-1.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-xs font-semibold text-white">
            {(user?.fullName ?? "?").trim().charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 text-xs text-slate-400">
            <div className="truncate font-medium text-slate-100">{user?.fullName ?? "…"}</div>
            <div className="truncate capitalize">{user?.role?.replace(/_/g, " ") ?? ""}</div>
          </div>
        </div>
        <button
          onClick={logout}
          className="w-full rounded-xl px-3 py-2 text-left text-sm text-slate-400 transition-colors hover:bg-white/5 hover:text-rose-300"
        >
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-paper lg:flex">
      {/* desktop sidebar */}
      <aside className="hidden w-60 shrink-0 lg:sticky lg:top-0 lg:block lg:h-screen">
        {sidebar()}
      </aside>

      {/* mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setOpen(false)} />
          <aside className="animate-fade-in absolute inset-y-0 left-0 w-64 shadow-xl">
            {sidebar(() => setOpen(false))}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* mobile top bar */}
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-slate-200/80 bg-paper/90 px-4 py-3 backdrop-blur lg:hidden">
          <button
            onClick={() => setOpen(true)}
            aria-label="Open menu"
            className="rounded-xl border border-slate-300 bg-white p-2 text-slate-600 shadow-sm"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M4 6h16M4 12h16M4 18h16" strokeLinecap="round" />
            </svg>
          </button>
          <span className="font-display text-lg text-slate-900">{brand}</span>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:py-9">{children}</main>
      </div>
    </div>
  );
}
