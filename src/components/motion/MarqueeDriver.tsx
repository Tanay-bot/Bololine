"use client";

import { useEffect, useRef } from "react";

// Pauses a <Marquee> off screen and leans it with scroll velocity (--skew).
export function MarqueeDriver() {
  const probe = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = probe.current?.closest<HTMLElement>("[data-marquee]");
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let lastY = window.scrollY;
    let vel = 0;
    const frame = () => {
      raf = 0;
      const y = window.scrollY;
      vel = vel * 0.82 + (y - lastY) * 0.18;
      lastY = y;
      el.style.setProperty("--skew", `${Math.max(-10, Math.min(10, vel * 0.3)).toFixed(2)}deg`);
      if (Math.abs(vel) > 0.05) raf = requestAnimationFrame(frame);
      else el.style.setProperty("--skew", "0deg");
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };
    const io = new IntersectionObserver(([e]) => {
      el.toggleAttribute("data-paused", !e.isIntersecting);
      if (reduce) return;
      if (e.isIntersecting) window.addEventListener("scroll", onScroll, { passive: true });
      else window.removeEventListener("scroll", onScroll);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);
  return <span ref={probe} hidden />;
}
