"use client";

import { useEffect, useImperativeHandle, useRef, type Ref } from "react";

export type Voice = { speaker: "agent" | "caller"; speaking: boolean; live: boolean; alarm: boolean };
export type WaveHandle = { draw: (now: number, voice: Voice, still?: boolean) => void };

const AGENT = [94, 234, 212];
const CALLER = [255, 181, 71];
const ALARM = [255, 77, 106];
const IDLE = [150, 160, 180];

// A synthetic voice: three soft sine ribbons that swell with "syllables".
// Drawn with additive blending, so overlaps glow without shadowBlur.
export function Waveform({ ref, className }: { ref: Ref<WaveHandle>; className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const state = useRef({ amp: 0.05, rgb: [...IDLE], w: 0, h: 0, dpr: 1 });
  const lastStill = useRef<Voice | null>(null);
  const api = useRef<WaveHandle | null>(null);

  useEffect(() => {
    const el = canvas.current!;
    const size = () => {
      const r = el.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (r.width === state.current.w && r.height === state.current.h && dpr === state.current.dpr) return;
      state.current.w = r.width;
      state.current.h = r.height;
      state.current.dpr = dpr;
      el.width = Math.round(r.width * dpr);
      el.height = Math.round(r.height * dpr);
      // Resizing clears the canvas; repaint a still frame if there is one.
      if (lastStill.current) api.current?.draw(2400, lastStill.current, true);
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useImperativeHandle(ref, () => (api.current = {
    draw(now, voice, still) {
      if (still) lastStill.current = voice;
      const el = canvas.current;
      const ctx = el?.getContext("2d");
      if (!el || !ctx) return;
      const s = state.current;
      const { w, h, dpr } = s;
      if (!w) return;
      const t = now / 1000;

      // Syllable envelope: two beating sines make it feel like speech.
      const syll = 0.45 + 0.55 * Math.abs(Math.sin(t * 9.1) * Math.sin(t * 3.7 + 1.3));
      const target = voice.speaking ? 0.35 + 0.65 * syll : voice.alarm ? 0.22 + 0.2 * Math.abs(Math.sin(t * 18)) : voice.live ? 0.07 : 0.035;
      s.amp = still ? 0.8 : s.amp + (target - s.amp) * 0.12;
      const goal = voice.alarm ? ALARM : !voice.live ? IDLE : voice.speaker === "agent" ? AGENT : CALLER;
      for (let i = 0; i < 3; i++) s.rgb[i] = still ? goal[i] : s.rgb[i] + (goal[i] - s.rgb[i]) * 0.08;
      const [r, g, b] = s.rgb.map(Math.round);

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
        const steps = 90;
        for (let i = 0; i <= steps; i++) {
          const x = (i / steps) * w;
          const u = i / steps;
          const env = Math.pow(Math.sin(Math.PI * u), 2.2);
          const y =
            mid +
            Math.sin(u * Math.PI * 2 * rb.k + t * rb.sp + rb.ph) *
              Math.sin(u * Math.PI * 1.3 + t * 0.7) *
              env *
              s.amp *
              rb.a *
              (h * 0.46);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = `rgba(${r},${g},${b},${rb.al})`;
        ctx.lineWidth = rb.wd;
        ctx.stroke();
        // A soft wide pass under the line, for glow.
        ctx.strokeStyle = `rgba(${r},${g},${b},${rb.al * 0.18})`;
        ctx.lineWidth = rb.wd * 6;
        ctx.stroke();
      }
      // Bright core where the ribbons meet.
      const grad = ctx.createRadialGradient(w / 2, mid, 0, w / 2, mid, w * 0.35);
      grad.addColorStop(0, `rgba(${r},${g},${b},${0.1 + s.amp * 0.16})`);
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = "source-over";
    },
  }));

  return <canvas ref={canvas} className={className} aria-hidden="true" />;
}
