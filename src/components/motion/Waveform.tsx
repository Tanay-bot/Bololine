"use client";

import { useEffect, useImperativeHandle, useRef, type Ref } from "react";

export type Voice = {
  /** Someone is talking: the ribbons swell with "syllables". */
  speaking: boolean;
  /** The line is open (a call is live). Otherwise the wave rests, grey. */
  live: boolean;
  /** Missed / unanswered: a fast red tremor. */
  alarm?: boolean;
  /** Ribbon colour while live, as "#rrggbb". Defaults to brand teal. */
  color?: string;
};
export type WaveHandle = { draw: (now: number, voice: Voice, still?: boolean) => void };

const IDLE = [150, 160, 180];
const ALARM = [255, 77, 106];
const TEAL = "#5eead4";

function rgbOf(hex: string): number[] {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
}

type WaveState = { amp: number; rgb: number[]; w: number; h: number; dpr: number; still: Voice | null };

function paint(el: HTMLCanvasElement | null, st: WaveState, now: number, v: Voice, still?: boolean) {
  if (still) st.still = v;
  const ctx = el?.getContext("2d");
  if (!el || !ctx) return;
  const { w, h, dpr } = st;
  if (!w) return;
  const t = now / 1000;
  const syll = 0.45 + 0.55 * Math.abs(Math.sin(t * 9.1) * Math.sin(t * 3.7 + 1.3));
  const target = v.speaking
    ? 0.35 + 0.65 * syll
    : v.alarm
      ? 0.22 + 0.2 * Math.abs(Math.sin(t * 18))
      : v.live
        ? 0.07
        : 0.035;
  st.amp = still ? 0.8 : st.amp + (target - st.amp) * 0.12;
  const goal = v.alarm ? ALARM : v.live ? rgbOf(v.color ?? TEAL) : IDLE;
  for (let i = 0; i < 3; i++) st.rgb[i] = still ? goal[i] : st.rgb[i] + (goal[i] - st.rgb[i]) * 0.08;
  const [r, g, b] = st.rgb.map(Math.round);

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  ctx.globalCompositeOperation = "lighter";
  const mid = h / 2;
  const ribbons = [
    { k: 2.2, sp: 1.6, a: 1, wd: 2, al: 0.95, ph: 0 },
    { k: 3.4, sp: -2.3, a: 0.7, wd: 1.4, al: 0.55, ph: 1.7 },
    { k: 1.4, sp: 1.1, a: 0.85, wd: 1, al: 0.4, ph: 3.1 },
  ];
  for (const rb of ribbons) {
    ctx.beginPath();
    const steps = 72;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const x = u * w;
      const env = Math.pow(Math.sin(Math.PI * u), 2.2);
      const y =
        mid +
        Math.sin(u * Math.PI * 2 * rb.k + t * rb.sp + rb.ph) * Math.sin(u * Math.PI * 1.3 + t * 0.7) * env * st.amp * rb.a * (h * 0.46);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = `rgba(${r},${g},${b},${rb.al})`;
    ctx.lineWidth = rb.wd;
    ctx.stroke();
    ctx.strokeStyle = `rgba(${r},${g},${b},${rb.al * 0.18})`;
    ctx.lineWidth = rb.wd * 6;
    ctx.stroke();
  }
  const grad = ctx.createRadialGradient(w / 2, mid, 0, w / 2, mid, w * 0.35);
  grad.addColorStop(0, `rgba(${r},${g},${b},${0.1 + st.amp * 0.16})`);
  grad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = "source-over";
}

/**
 * A synthetic voice: three soft sine ribbons that swell with syllables,
 * drawn additively so overlaps glow (no shadowBlur).
 *
 * Two ways to drive it:
 * - `autoplay` + `voice`: it runs its own loop while on screen.
 * - `ref`: the parent calls `ref.current.draw(now, voice)` from its own loop
 *   (CallCard does this so one rAF drives everything).
 * With reduced motion it paints one full, still frame.
 */
export function Waveform({
  ref,
  className,
  autoplay = false,
  voice,
}: {
  ref?: Ref<WaveHandle>;
  className?: string;
  autoplay?: boolean;
  voice?: Voice;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const state = useRef<WaveState>({ amp: 0.05, rgb: [...IDLE], w: 0, h: 0, dpr: 1, still: null });
  const voiceRef = useRef<Voice>(voice ?? { speaking: true, live: true });
  useEffect(() => {
    voiceRef.current = voice ?? { speaking: true, live: true };
  });

  useImperativeHandle(ref, () => ({
    draw: (now, v, still) => paint(canvas.current, state.current, now, v, still),
  }));

  useEffect(() => {
    const el = canvas.current!;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const size = () => {
      const r = el.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const st = state.current;
      if (r.width === st.w && r.height === st.h && dpr === st.dpr) return;
      st.w = r.width;
      st.h = r.height;
      st.dpr = dpr;
      el.width = Math.round(r.width * dpr);
      el.height = Math.round(r.height * dpr);
      if (st.still) paint(el, st, 2400, st.still, true);
      else if (autoplay && reduce) paint(el, st, 2400, voiceRef.current, true);
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(el);
    if (!autoplay) return () => ro.disconnect();
    if (reduce) {
      paint(el, state.current, 2400, voiceRef.current, true);
      return () => ro.disconnect();
    }
    // One frame straight away, so there is never an empty box.
    paint(el, state.current, 2400, voiceRef.current, true);
    state.current.still = null;
    let raf = 0;
    let running = false;
    const loop = (now: number) => {
      paint(el, state.current, now, voiceRef.current);
      raf = requestAnimationFrame(loop);
    };
    const setRun = (on: boolean) => {
      if (on === running) return;
      running = on;
      if (on) raf = requestAnimationFrame(loop);
      else cancelAnimationFrame(raf);
    };
    let onScreen = false;
    const io = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting;
      setRun(onScreen && !document.hidden);
    });
    io.observe(el);
    const onVis = () => setRun(onScreen && !document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      cancelAnimationFrame(raf);
    };
  }, [autoplay]);

  return <canvas ref={canvas} className={className} aria-hidden="true" />;
}
