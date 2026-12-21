import Link from "next/link";
import type { ReactNode } from "react";
import { signOut } from "@/lib/auth/actions";
import { requireAdmin, requireOwner } from "@/lib/auth/session";
import { Logo } from "@/components/ui/Logo";
import { DashboardNav, type NavItem } from "./DashboardNav";
import { btnSecondary } from "./ui";

// Guarded page shells for the owner dashboard and the admin area. The shell is
// async and reads the session, so layouts wrap it in <Suspense> (see
// app/(dashboard)/dashboard/layout.tsx and admin/layout.tsx). requireOwner /
// requireAdmin verify the session and the public.users role on every request.

const OWNER_NAV: NavItem[] = [
  { href: "/dashboard", label: "Calls", match: "calls" },
  { href: "/dashboard/inbox", label: "Inbox", match: "prefix" },
  { href: "/dashboard/business", label: "Business", match: "prefix" },
  { href: "/dashboard/setup", label: "Setup", match: "prefix" },
];

const ADMIN_NAV: NavItem[] = [
  { href: "/admin", label: "Businesses", match: "businesses" },
  { href: "/admin/leads", label: "Leads", match: "prefix" },
  { href: "/admin/businesses/new", label: "Add business", match: "exact" },
];

function Chrome({
  home,
  label,
  sub,
  items,
  children,
}: {
  home: string;
  label: string;
  sub: string | null;
  items: NavItem[];
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-50 border-b border-white/[0.06] bg-night-950/90 backdrop-blur">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-gutter pb-1 pt-2.5">
          <Link href={home} aria-label="BoloLine dashboard home" className="shrink-0 rounded-lg">
            <Logo size="sm" />
          </Link>
          <div className="flex min-w-0 items-center gap-3">
            <div className="min-w-0 text-right">
              <p className="truncate text-sm font-bold text-moon">{label}</p>
              {sub && <p className="hidden truncate text-xs text-haze sm:block">{sub}</p>}
            </div>
            <form action={signOut}>
              <button type="submit" className={`${btnSecondary} min-h-10 px-3.5 text-sm`}>
                Sign out
              </button>
            </form>
          </div>
        </div>
        <div className="mx-auto w-full max-w-5xl px-gutter">
          <DashboardNav items={items} />
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-gutter py-6 sm:py-8">
        {children}
      </main>
    </div>
  );
}

export async function OwnerChrome({ children }: { children: ReactNode }) {
  const viewer = await requireOwner();
  return (
    <Chrome
      home="/dashboard"
      label={viewer.businessName ?? "Your business"}
      sub={viewer.email}
      items={OWNER_NAV}
    >
      {children}
    </Chrome>
  );
}

export async function AdminChrome({ children }: { children: ReactNode }) {
  const viewer = await requireAdmin();
  return (
    <Chrome home="/admin" label="BoloLine team" sub={viewer.email} items={ADMIN_NAV}>
      {children}
    </Chrome>
  );
}
