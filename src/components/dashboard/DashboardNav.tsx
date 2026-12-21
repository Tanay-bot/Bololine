"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavItem = {
  href: string;
  label: string;
  /**
   * exact: only this page. prefix: this page and pages under it.
   * calls: /dashboard and /dashboard/calls/* (the Calls tab stays lit on a call page).
   * businesses: /admin and /admin/businesses/[id], but not /admin/businesses/new.
   */
  match: "exact" | "prefix" | "calls" | "businesses";
};

function isActive(pathname: string, item: NavItem): boolean {
  switch (item.match) {
    case "exact":
      return pathname === item.href;
    case "prefix":
      return pathname === item.href || pathname.startsWith(`${item.href}/`);
    case "calls":
      return pathname === "/dashboard" || pathname.startsWith("/dashboard/calls/");
    case "businesses":
      return (
        pathname === "/admin" ||
        (pathname.startsWith("/admin/businesses/") && pathname !== "/admin/businesses/new")
      );
  }
}

/** Horizontal tab bar. The active tab gets aria-current="page". */
export function DashboardNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Dashboard" className="-mx-1 flex items-center gap-1 overflow-x-auto px-1 pb-1">
      {items.map((item) => {
        const active = isActive(pathname, item);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`inline-flex min-h-11 items-center whitespace-nowrap rounded-chip border px-3.5 text-sm font-semibold transition-colors ${
              active
                ? "border-glow-teal/35 bg-glow-teal/15 text-glow-teal-soft"
                : "border-transparent text-mist hover:bg-white/[0.05] hover:text-moon"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
