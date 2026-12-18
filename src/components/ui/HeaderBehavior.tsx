"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Small progressive enhancement for SiteHeader's native <details> menus:
 * closes them after navigation, on Escape and on a tap outside, and marks the
 * current page's links with aria-current. Without JavaScript the menus still
 * open and close normally.
 */
export function HeaderBehavior() {
  const pathname = usePathname();

  useEffect(() => {
    const header = document.querySelector<HTMLElement>("[data-site-header]");
    if (!header) return;
    header.querySelectorAll("details[open]").forEach((d) => d.removeAttribute("open"));
    header.querySelectorAll<HTMLAnchorElement>("a[href]").forEach((a) => {
      if (a.getAttribute("href") === pathname) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
  }, [pathname]);

  useEffect(() => {
    const header = document.querySelector<HTMLElement>("[data-site-header]");
    if (!header) return;
    const closeAll = (except?: Element | null) =>
      header.querySelectorAll("details[open]").forEach((d) => {
        if (d !== except) d.removeAttribute("open");
      });
    const onKey = (e: KeyboardEvent) => {
      // Keyboard navigation: lay out deferred sections for real (see
      // home.module.css .cv) so focus scrolls to the right place.
      if (e.key === "Tab") document.documentElement.dataset.kbd = "1";
      if (e.key !== "Escape") return;
      const open = header.querySelector<HTMLDetailsElement>("details[open]");
      if (!open) return;
      open.removeAttribute("open");
      open.querySelector("summary")?.focus();
    };
    const onPointer = (e: PointerEvent) => {
      const target = e.target as Element | null;
      closeAll(target?.closest("details"));
    };
    // If layout shifted while focus moved, bring the focused element back into view.
    const onFocus = (e: FocusEvent) => {
      const el = e.target as HTMLElement | null;
      if (!el || !document.documentElement.dataset.kbd) return;
      requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        if (r.bottom < 0 || r.top > window.innerHeight) el.scrollIntoView({ block: "center" });
      });
    };
    document.addEventListener("focusin", onFocus);
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("focusin", onFocus);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, []);

  return null;
}
