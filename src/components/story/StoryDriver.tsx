"use client";

import { useEffect } from "react";

// Drives the /how-it-works stage. It never renders anything: it watches the
// step articles scroll past a focus line and writes data-step / data-on /
// aria-current onto the server-rendered stage, plus --p (0..1) for the
// progress bar. Under reduced motion the CSS shows the stacked stills and
// this does nothing. It pauses the stage's CSS animations while off screen (browsers already
// pause them in hidden tabs).

export function StoryDriver({ rootId }: { rootId: string }) {
  useEffect(() => {
    const root = document.getElementById(rootId);
    const stage = root?.querySelector<HTMLElement>("[data-stage]");
    const canvas = stage?.querySelector<HTMLElement>("[data-canvas]");
    if (!root || !stage || !canvas) return;
    const arts = Array.from(root.querySelectorAll<HTMLElement>("[data-step-article]"));
    const scenes = Array.from(canvas.querySelectorAll<HTMLElement>("[data-scene]"));
    const links = Array.from(stage.querySelectorAll<HTMLAnchorElement>("a[data-n]"));
    const num = stage.querySelector<HTMLElement>("[data-hud-num]");
    const clock = stage.querySelector<HTMLElement>("[data-hud-clock]");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const wide = window.matchMedia("(min-width: 1024px)");

    let step = 0;
    const show = (n: number) => {
      if (n === step) return;
      step = n;
      canvas.dataset.step = String(n);
      scenes.forEach((el, i) => {
        el.toggleAttribute("data-on", i + 1 === n);
        // scenes already passed leave upward, the ones ahead wait below
        el.toggleAttribute("data-past", i + 1 < n);
      });
      arts.forEach((el, i) => el.toggleAttribute("data-active", i + 1 === n));
      links.forEach((a, i) => (i + 1 === n ? a.setAttribute("aria-current", "step") : a.removeAttribute("aria-current")));
      if (num) num.textContent = String(n).padStart(2, "0");
      if (clock) clock.textContent = arts[n - 1]?.dataset.clock ?? "";
    };

    let raf = 0;
    const update = () => {
      raf = 0;
      if (still.matches || !arts.length) return;
      const vh = window.innerHeight;
      const focus = vh * (wide.matches ? 0.55 : 0.8);
      let n = 1;
      arts.forEach((a, i) => {
        if (a.getBoundingClientRect().top < focus) n = i + 1;
      });
      const first = arts[0].getBoundingClientRect().top;
      const last = arts[arts.length - 1].getBoundingClientRect().bottom;
      const p = Math.min(1, Math.max(0, (focus - first) / Math.max(1, last - first)));
      root.style.setProperty("--p", p.toFixed(3));
      show(n);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    // The stage is server-rendered paused, so scene 1 plays from its first
    // frame when the story scrolls near, not at page load.
    const io = new IntersectionObserver(([e]) => stage.toggleAttribute("data-paused", !e.isIntersecting), {
      rootMargin: "0px 0px 15% 0px",
    });
    io.observe(root);

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [rootId]);

  return null;
}
