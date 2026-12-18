"use client";

import { useEffect } from "react";

// One small scroll loop for the whole page. Each pinned section
// ([data-kc-pin]) gets --p (0 → 1 as you scroll through it) and --f (the
// "fill", which runs between data-from and data-to). Numbers marked
// [data-kc-count] count up with the fill. CSS does everything else.
// Without JS, or with reduced motion, the CSS defaults show the end state.
export function ScrollDriver() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".kc");
    if (!root) return;
    // With reduced motion the stats stay in their finished state (the CSS
    // default); only the stamp's show/hide still follows the scroll.
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const pins = (reduce ? [] : Array.from(root.querySelectorAll<HTMLElement>("[data-kc-pin]")).map((el) => ({
      el,
      from: Number(el.dataset.from ?? 0),
      to: Number(el.dataset.to ?? 1),
      counts: Array.from(el.querySelectorAll<HTMLElement>("[data-kc-count]")).map((c) => ({
        c,
        target: Number(c.dataset.kcCount),
        dec: Number(c.dataset.dec ?? 0),
        last: "",
      })),
      lastP: -1,
    })));
    const skewers = Array.from(root.querySelectorAll<HTMLElement>("[data-kc-skew]"));

    let raf = 0;
    let lastY = window.scrollY;
    let vel = 0;
    let stamped = false;

    const frame = () => {
      raf = 0;
      const vh = window.innerHeight;
      let pinned = false;
      for (const pin of pins) {
        const r = pin.el.getBoundingClientRect();
        if (r.top <= 0 && r.bottom >= vh) pinned = true;
        // Pins further than a screen away keep their finished (readable)
        // state; they reset to 0 just before they scroll into view.
        if (r.bottom < -vh || r.top > vh * 1.05) continue;
        const span = Math.max(1, r.height - vh);
        const p = Math.min(1, Math.max(0, -r.top / span));
        if (Math.abs(p - pin.lastP) < 0.0005) continue;
        pin.lastP = p;
        const f = Math.min(1, Math.max(0, (p - pin.from) / (pin.to - pin.from)));
        const e = 1 - Math.pow(1 - f, 3);
        pin.el.style.setProperty("--p", p.toFixed(4));
        pin.el.style.setProperty("--f", e.toFixed(4));
        for (const k of pin.counts) {
          const text = (k.target * e).toFixed(k.dec);
          if (text !== k.last) {
            k.last = text;
            k.c.textContent = text;
          }
        }
      }

      // Scroll velocity skews the marquee wall a little.
      const y = window.scrollY;
      vel = vel * 0.8 + (y - lastY) * 0.2;
      lastY = y;
      const skew = Math.max(-8, Math.min(8, vel * 0.25));
      for (const s of skewers) s.style.setProperty("--kc-skew", `${skew.toFixed(2)}deg`);
      if (Math.abs(vel) > 0.05) schedule();

      // The floating stamp steps aside while a full-screen stat is pinned.
      const showStamp = y > vh * 0.7 && !pinned;
      if (showStamp !== stamped) {
        stamped = showStamp;
        root.toggleAttribute("data-kc-scrolled", showStamp);
      }
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };

    root.setAttribute("data-kc-js", "");
    frame();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  return null;
}
