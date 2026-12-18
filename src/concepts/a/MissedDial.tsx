"use client";

import { useEffect, useRef } from "react";

// An illustrative day of calls at a busy restaurant (not data). Hours, 0-24.
const CALLS = [
  8.6, 9.4, 10.2, 10.7, 11.6, 11.9, 12.1, 12.3, 12.5, 12.75, 13.0, 13.3, 13.6, 14.4, 15.2, 16.1, 17.0, 17.8, 18.2,
  18.5, 18.8, 19.1, 19.4, 19.7, 20.1, 20.5, 20.9, 21.78, 22.3, 22.9,
];
const busy = (h: number) => h < 11 || (h >= 11.5 && h < 14) || (h >= 18 && h < 21) || h >= 21.5;

const PERIODS: [number, string][] = [
  [0, "Closed. Calls go to voicemail."],
  [11, "Opening up."],
  [11.5, "Lunch rush. Nobody can grab the phone."],
  [14, "Afternoon lull. Staff picks up."],
  [18, "Dinner rush. Hands full, phone ringing."],
  [21.5, "Closing up. The phone rings at 9:47 PM."],
];

const C = 200;
function polar(h: number, r: number) {
  const a = (h / 24) * Math.PI * 2 - Math.PI / 2;
  return [C + Math.cos(a) * r, C + Math.sin(a) * r];
}
function fmt(h: number) {
  const hh = Math.floor(h) % 24;
  const mm = Math.floor((h - Math.floor(h)) * 60);
  const ap = hh < 12 ? "AM" : "PM";
  const h12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${h12}:${String(mm).padStart(2, "0")} ${ap}`;
}
function arc(h0: number, h1: number, r: number) {
  const [x0, y0] = polar(h0, r);
  const [x1, y1] = polar(h1, r);
  const large = (h1 - h0) / 24 > 0.5 ? 1 : 0;
  return `M${x0.toFixed(1)} ${y0.toFixed(1)} A${r} ${r} 0 ${large} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`;
}
const clamp = (x: number) => Math.min(1, Math.max(0, x));

// Scroll drives a 24-hour dial: calls land as the hand sweeps, the busy ones
// flash red, then BoloLine switches on and flips them all to answered.
export function MissedDial({ statValue, statText, statSource }: { statValue: string; statText: string; statSource: string }) {
  const section = useRef<HTMLElement>(null);
  const dots = useRef<(SVGGElement | null)[]>([]);
  const timeRef = useRef<HTMLSpanElement>(null);
  const capRef = useRef<HTMLSpanElement>(null);
  const numRef = useRef<HTMLSpanElement>(null);
  const target = Number.parseFloat(statValue);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = section.current!;
    el.dataset.live = "";
    let raf = 0;
    let lastStage = "";
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const span = r.height - window.innerHeight;
      const p = clamp(-r.top / Math.max(1, span));
      const day = clamp(p / 0.48);
      const save = clamp((p - 0.5) / 0.2);
      const hour = day * 24;
      const stage = p < 0.5 ? "day" : p < 0.74 ? "save" : "stat";
      if (stage !== lastStage) {
        el.dataset.stage = stage;
        lastStage = stage;
      }
      el.style.setProperty("--hand", `${day * 360}deg`);
      el.style.setProperty("--sweep", `${save * 360}deg`);
      CALLS.forEach((h, i) => {
        const d = dots.current[i];
        if (!d) return;
        let s = "";
        if (h <= hour) s = busy(h) ? (save * 24 >= h ? "saved" : "miss") : "ok";
        if (d.dataset.s !== s) d.dataset.s = s;
      });
      if (timeRef.current) timeRef.current.textContent = stage === "day" ? fmt(hour) : "BoloLine on";
      if (capRef.current) {
        const cap =
          stage === "day" ? [...PERIODS].reverse().find(([h]) => hour >= h)![1] : "Every one answered, in their language.";
        if (capRef.current.textContent !== cap) capRef.current.textContent = cap;
      }
      if (numRef.current) {
        const n = Math.round(target * clamp((p - 0.74) / 0.12));
        numRef.current.textContent = `${n}%`;
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    let attached = false;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !attached) {
        attached = true;
        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("resize", onScroll, { passive: true });
        onScroll();
      } else if (!e.isIntersecting && attached) {
        attached = false;
        window.removeEventListener("scroll", onScroll);
        window.removeEventListener("resize", onScroll);
      }
    });
    io.observe(el);
    update();
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [target]);

  const ticks = Array.from({ length: 96 }, (_, i) => i / 4);

  return (
    <section ref={section} className="ca-day" data-stage="stat" aria-labelledby="ca-day-title">
      <div className="ca-day-pin">
        <div className="ca-day-copy">
          <p className="ca-eyebrow">
            <span className="ca-eyebrow-dot ca-eyebrow-dot--red" /> One day, illustrated
          </p>
          <h2 id="ca-day-title" className="ca-h2">
            The phone rings hardest when <em>nobody can answer.</em>
          </h2>
        </div>

        <div className="ca-dial">
          <div className="ca-dial-sweep" aria-hidden="true" />
          <div className="ca-dial-sweep ca-dial-sweep--save" aria-hidden="true" />
          <svg viewBox="0 0 400 400" className="ca-dial-svg" aria-hidden="true">
            <circle cx={C} cy={C} r={176} className="ca-dial-ring" />
            <circle cx={C} cy={C} r={100} className="ca-dial-inner" />
            {/* busy windows */}
            <path d={arc(0, 11, 184)} className="ca-dial-busy" />
            <path d={arc(11.5, 14, 184)} className="ca-dial-busy" />
            <path d={arc(18, 21, 184)} className="ca-dial-busy" />
            <path d={arc(21.5, 23.99, 184)} className="ca-dial-busy" />
            {ticks.map((h) => {
              const major = h % 3 === 0;
              const [x0, y0] = polar(h, major ? 164 : 170);
              const [x1, y1] = polar(h, 176);
              return (
                <line
                  key={h}
                  x1={x0.toFixed(1)}
                  y1={y0.toFixed(1)}
                  x2={x1.toFixed(1)}
                  y2={y1.toFixed(1)}
                  className={major ? "ca-tick ca-tick--major" : "ca-tick"}
                />
              );
            })}
            {[
              [0, "12 AM"],
              [6, "6 AM"],
              [12, "12 PM"],
              [18, "6 PM"],
            ].map(([h, label]) => {
              const [x, y] = polar(h as number, 146);
              return (
                <text key={label} x={x.toFixed(1)} y={y.toFixed(1)} className="ca-dial-label" textAnchor="middle" dominantBaseline="middle">
                  {label}
                </text>
              );
            })}
            {CALLS.map((h, i) => {
              const [x, y] = polar(h, [134, 122, 110][i % 3]);
              const special = h === 21.78;
              return (
                <g
                  key={h}
                  ref={(n) => {
                    dots.current[i] = n;
                  }}
                  className={`ca-call${special ? " ca-call--special" : ""}`}
                  data-s={busy(h) ? "saved" : "ok"}
                >
                  <circle cx={x.toFixed(1)} cy={y.toFixed(1)} r={special ? 12 : 9} className="ca-call-burst" />
                  <circle cx={x.toFixed(1)} cy={y.toFixed(1)} r={special ? 6 : 4.5} className="ca-call-dot" />
                </g>
              );
            })}
            <g className="ca-hand">
              <line x1={C} y1={C - 100} x2={C} y2={C - 182} />
              <circle cx={C} cy={C - 182} r={4} />
            </g>
          </svg>

          <div className="ca-dial-center" aria-hidden="true">
            <span ref={timeRef} className="ca-dial-time ca-mono">
              BoloLine on
            </span>
            <span ref={capRef} className="ca-dial-cap">
              Every one answered, in their language.
            </span>
          </div>

          <figure className="ca-stat">
            <p className="ca-stat-num">
              <span ref={numRef} aria-hidden="true">
                {statValue}
              </span>
              <span className="sr-only">{statValue}</span>
            </p>
            <blockquote className="ca-stat-text">{statText}</blockquote>
            <figcaption className="ca-stat-src">Source: {statSource}</figcaption>
          </figure>
        </div>

        <ul className="ca-legend" aria-label="Legend">
          <li>
            <i className="bg-[#ff4d6a]" /> Missed
          </li>
          <li>
            <i className="bg-[#e8e6e1]" /> Staff picked up
          </li>
          <li>
            <i className="bg-[#5eead4]" /> BoloLine answered
          </li>
        </ul>
      </div>
    </section>
  );
}
