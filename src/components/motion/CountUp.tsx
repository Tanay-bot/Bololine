"use client";

import { useEffect, useRef } from "react";

/**
 * A number that counts up the first time it scrolls into view. The server
 * renders the final value (so no-JS and reduced motion show the real number),
 * and screen readers always get the final value.
 */
export function CountUp({
  value,
  decimals = 0,
  prefix = "",
  suffix = "",
  duration = 1400,
  className,
}: {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  duration?: number;
  className?: string;
}) {
  const el = useRef<HTMLSpanElement>(null);
  const final = `${prefix}${value.toFixed(decimals)}${suffix}`;

  useEffect(() => {
    const node = el.current!;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = node.getBoundingClientRect();
    // Already on screen at load: leave it alone (no flash from final → 0).
    if (r.top < window.innerHeight && r.bottom > 0) return;
    const write = (v: number) => (node.textContent = `${prefix}${v.toFixed(decimals)}${suffix}`);
    write(0);
    let raf = 0;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        const t0 = performance.now();
        const tick = (now: number) => {
          const p = Math.min(1, (now - t0) / duration);
          write(value * (1 - Math.pow(1 - p, 3)));
          if (p < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      },
      { threshold: 0.6 },
    );
    io.observe(node);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [value, decimals, prefix, suffix, duration]);

  return (
    <span className={className}>
      <span className="sr-only">{final}</span>
      <span ref={el} aria-hidden="true" style={{ fontVariantNumeric: "tabular-nums" }}>
        {final}
      </span>
    </span>
  );
}
