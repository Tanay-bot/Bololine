"use client";

import { useEffect, useRef } from "react";

// Scroll controller for the hero + zoom story. It writes a few CSS custom
// properties and a data-step attribute on the sticky stage; all the visuals
// are CSS. With reduced motion it does nothing and the CSS lays the story out
// as still frames.

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// Step boundaries in scroll progress (0..1 across the story).
const STEPS = [0.035, 0.25, 0.41, 0.55, 0.69];

export function Story({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = ref.current!;
    const stage = section.querySelector<HTMLElement>("[data-cb-stage]")!;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    let last = -1;
    const update = () => {
      raf = 0;
      const rect = section.getBoundingClientRect();
      const span = Math.max(1, rect.height - window.innerHeight);
      const p = Math.min(1, Math.max(0, -rect.top / span));
      if (Math.abs(p - last) < 0.0005) return;
      last = p;
      const zoom = smooth(0.03, 0.3, p);
      const portal = smooth(0.23, 0.33, p);
      stage.style.setProperty("--hero-out", smooth(0.01, 0.1, p).toFixed(4));
      stage.style.setProperty("--zoom", (1 + zoom * zoom * 5.5).toFixed(4));
      stage.style.setProperty("--lock", smooth(0.04, 0.22, p).toFixed(4));
      stage.style.setProperty("--portal", portal.toFixed(4));
      stage.style.setProperty("--p", p.toFixed(4));
      let step = 0;
      while (step < STEPS.length && p >= STEPS[step]) step++;
      if (stage.dataset.step !== String(step)) stage.dataset.step = String(step);
      const cover = portal > 0.995 ? "1" : "0";
      if (stage.dataset.cover !== cover) stage.dataset.cover = cover;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <section ref={ref} className="cb-story" aria-label="BoloLine across Fort Bend County, then one call at Spice Garden">
      <div className="cb-stage" data-cb-stage data-step="0" data-cover="0">
        {children}
      </div>
    </section>
  );
}
