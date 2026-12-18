"use client";

import { useEffect, useRef } from "react";

// Drives one <StatFill>: while it is near the screen, writes --p (0→1 through
// the pinned scroll) and --f (the eased fill) and counts the number up.
// Does nothing with reduced motion, so the CSS default (finished) shows.
export function StatFillDriver() {
  const probe = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = probe.current?.closest<HTMLElement>("[data-statfill]");
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const value = Number(el.dataset.value);
    const dec = Number(el.dataset.decimals ?? 0);
    const counts = Array.from(el.querySelectorAll<HTMLElement>("[data-count]"));
    el.dataset.live = "";
    let raf = 0;
    let lastP = -1;
    let lastText = "";

    const frame = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const span = Math.max(1, r.height - vh);
      const p = Math.min(1, Math.max(0, -r.top / span));
      if (Math.abs(p - lastP) < 0.0005) return;
      lastP = p;
      // The fill runs over the first ~60% of the pinned scroll, then holds.
      const f = Math.min(1, Math.max(0, (p - 0.04) / 0.56));
      const e = 1 - Math.pow(1 - f, 3);
      el.style.setProperty("--p", p.toFixed(4));
      el.style.setProperty("--f", e.toFixed(4));
      el.toggleAttribute("data-done", f >= 0.98);
      const text = (value * e).toFixed(dec);
      if (text !== lastText) {
        lastText = text;
        for (const c of counts) c.textContent = text;
      }
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };

    let listening = false;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && !listening) {
          listening = true;
          window.addEventListener("scroll", schedule, { passive: true });
          window.addEventListener("resize", schedule);
          schedule();
        } else if (!e.isIntersecting && listening) {
          listening = false;
          window.removeEventListener("scroll", schedule);
          window.removeEventListener("resize", schedule);
        }
      },
      { rootMargin: "50% 0px" },
    );
    io.observe(el);
    frame();
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      delete el.dataset.live;
    };
  }, []);

  return <span ref={probe} hidden />;
}
