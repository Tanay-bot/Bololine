"use client";

import { useEffect, useRef } from "react";
import { LANGUAGES } from "@/lib/options";
import { LANG_COLOR, rng } from "./map-data";

// 78%: a hundred lit homes; when the section comes into view, 78 of them go
// dark. Then they come back on in the six language colours. Order and timing
// are seeded, so server and client render the same markup.

const r = rng(78);
const order = Array.from({ length: 100 }, (_, i) => i);
for (let i = order.length - 1; i > 0; i--) {
  const j = Math.floor(r() * (i + 1));
  [order[i], order[j]] = [order[j], order[i]];
}
const OUT = new Map(order.slice(0, 78).map((idx, k) => [idx, k]));
const CODES = LANGUAGES.map((l) => l.code);

export function LightsOut({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!;
    const grid = el.querySelector(".cb-homes")!;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          el.classList.add("is-on");
          io.disconnect();
        }
      },
      { threshold: 0.6 },
    );
    io.observe(grid);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className="cb-lights">
      <div className="cb-homes" aria-hidden="true">
        {Array.from({ length: 100 }, (_, i) => {
          const k = OUT.get(i);
          const style =
            k === undefined
              ? undefined
              : ({
                  "--d": `${(0.25 + k * 0.03 + (k % 7) * 0.02).toFixed(2)}s`,
                  "--d2": `${(4.6 + ((i % 10) + Math.floor(i / 10)) * 0.07).toFixed(2)}s`,
                  "--lc": LANG_COLOR[CODES[(i * 7 + Math.floor(i / 10)) % CODES.length]],
                } as React.CSSProperties);
          return <span key={i} className={`cb-home${k === undefined ? "" : " out"}`} style={style} />;
        })}
      </div>
      {children}
    </div>
  );
}
