"use client";

import { useEffect, useRef } from "react";
import { LANGUAGES, type LanguageCode } from "@/lib/options";
import {
  BRAZOS,
  CITIES,
  HIGHWAYS,
  LAKES,
  LANG_RGB,
  LIGHT_COLORS,
  LIGHT_STRIDE,
  SHOPS,
  SPICE_GARDEN,
  buildLights,
  measure,
  pointAt,
  rng,
  runSliced,
  type Lights,
  type Pt,
  type ShopKind,
} from "./map-data";

// The living night map. Two stacked canvases: a static one that is drawn once
// (lights "switch on" in chunks), and a dynamic one for traffic and calls.
// Decorative only: the page says everything it shows in real text.

export type AnsweredDetail = { lang: LanguageCode; kind: ShopKind; city: string; name?: string };

const NATIVE: Record<LanguageCode, string> = Object.fromEntries(LANGUAGES.map((l) => [l.code, l.nativeName])) as Record<
  LanguageCode,
  string
>;
const CODES = LANGUAGES.map((l) => l.code);

const TRAVEL = 950;
const RING = 1350;
const HOLD = 2300;
const FADE = 900;
const LIFE = TRAVEL + RING + HOLD + FADE;

type Cam = { s: number; fx: number; fy: number; ox: number; oy: number };
type Call = {
  shop: number;
  x0: number;
  y0: number;
  cx: number;
  cy: number;
  x1: number;
  y1: number;
  lang: LanguageCode;
  t0: number;
  told: boolean;
};

function camera(w: number, h: number): Cam {
  if (w / h < 0.95) {
    const s = Math.min(w / 540, h / 600);
    return { s, fx: 530, fy: 470, ox: w * 0.5, oy: h * 0.56 };
  }
  const s = Math.max((w * 0.37) / 430, h / 900);
  return { s, fx: 510, fy: 466, ox: w * 0.565, oy: h * 0.47 };
}

const ICONS: Record<ShopKind, Path2D | null> = { restaurant: null, salon: null, auto: null, tutoring: null };
function icon(kind: ShopKind) {
  if (!ICONS[kind]) {
    const d = {
      restaurant: "M4 12h16a8 8 0 0 1-16 0z M9 3.5c-1.2 1.4 1.2 2.6 0 4.5 M15 3.5c-1.2 1.4 1.2 2.6 0 4.5",
      salon: "M7 7m-2.6 0a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0-5.2 0 M7 17m-2.6 0a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0-5.2 0 M9.2 8.6L20 18 M9.2 15.4L20 6",
      auto: "M16.5 3.5a4.5 4.5 0 0 0-4.2 6.1L4 17.9 6.1 20l8.3-8.3a4.5 4.5 0 0 0 6.1-4.2l-2.6 2.6-2.4-.6-.6-2.4z",
      tutoring: "M2 9.5 12 4.5l10 5-10 5z M6.5 11.8v4.4c3 2.2 8 2.2 11 0v-4.4",
    }[kind];
    ICONS[kind] = new Path2D(d);
  }
  return ICONS[kind]!;
}

function sprite(color: string, size = 32) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  const grd = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grd.addColorStop(0, "rgba(255,255,255,1)");
  grd.addColorStop(0.12, color);
  grd.addColorStop(0.34, color + "55");
  grd.addColorStop(1, color + "00");
  g.fillStyle = grd;
  g.fillRect(0, 0, size, size);
  return c;
}

function bez(c: Call, t: number): [number, number] {
  const u = 1 - t;
  return [u * u * c.x0 + 2 * u * t * c.cx + t * t * c.x1, u * u * c.y0 + 2 * u * t * c.cy + t * t * c.y1];
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);

export function NightMap() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const staticRef = useRef<HTMLCanvasElement>(null);
  const labelRef = useRef<HTMLCanvasElement>(null);
  const dynRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current!;
    const sc = staticRef.current!;
    const dc = dynRef.current!;
    const sctx = sc.getContext("2d")!;
    const lc = labelRef.current!;
    const lctx = lc.getContext("2d")!;
    const dctx = dc.getContext("2d")!;
    const stage = wrap.closest<HTMLElement>("[data-cb-stage]");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let lights: Lights | null = null;
    let W = 0;
    let H = 0;
    let dpr = 1;
    let cam: Cam = camera(1, 1);
    let sprites: HTMLCanvasElement[] = [];
    let langSprites: Partial<Record<LanguageCode, HTMLCanvasElement>> = {};
    let roads: { pts: Pt[]; cum: number[] }[] = [];
    let cars: { road: number; d: number; v: number; dir: 1 | -1 }[] = [];
    let callers: Pt[] = []; // screen-space homes calls can come from
    let twinkles: { x: number; y: number; r: number; ph: number; w: number }[] = [];
    let calls: Call[] = [];
    let shopLit: { until: number; lang: LanguageCode }[] = SHOPS.map(() => ({ until: 0, lang: "en" }));
    let nextSpawn = 0;
    let raf = 0;
    let visible = true;
    let revealCancel: (() => void) | null = null;
    let started = 0;

    const toScreen = (x: number, y: number): [number, number] => [(x - cam.fx) * cam.s + cam.ox, (y - cam.fy) * cam.s + cam.oy];
    const R = rng(7);

    function setup() {
      const rect = wrap.getBoundingClientRect();
      W = Math.max(1, Math.round(rect.width));
      H = Math.max(1, Math.round(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      for (const c of [sc, dc, lc]) {
        c.width = Math.round(W * dpr);
        c.height = Math.round(H * dpr);
      }
      cam = camera(W, H);
      sprites = LIGHT_COLORS.map((c) => sprite(c));
      langSprites = Object.fromEntries(CODES.map((code) => [code, sprite(rgbHex(LANG_RGB[code]))]));
      roads = HIGHWAYS.map((h) => {
        const pts = h.pts.map(([x, y]) => toScreen(x, y) as Pt);
        return { pts, cum: measure(pts) };
      });
      cars = [];
      roads.forEach((r, i) => {
        const len = r.cum[r.cum.length - 1];
        const n = Math.round(len / 46);
        for (let k = 0; k < n; k++) cars.push({ road: i, d: R() * len, v: (26 + R() * 30) * Math.max(0.7, cam.s), dir: R() < 0.5 ? 1 : -1 });
      });
      calls = [];
      const [px, py] = toScreen(...SHOPS[SPICE_GARDEN].at);
      stage?.style.setProperty("--pinx", `${px.toFixed(1)}px`);
      stage?.style.setProperty("--piny", `${py.toFixed(1)}px`);
    }

    function drawStaticBase() {
      const g = sctx;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      // Survey grid: faint lines and crosshairs, like a control-room plot.
      const step = 50;
      g.strokeStyle = "rgba(120,160,255,0.055)";
      g.lineWidth = 1;
      g.beginPath();
      for (let x = -100; x <= 1100; x += step) {
        const [sx] = toScreen(x, 0);
        g.moveTo(sx, 0);
        g.lineTo(sx, H);
      }
      for (let y = -100; y <= 1100; y += step) {
        const [, sy] = toScreen(0, y);
        g.moveTo(0, sy);
        g.lineTo(W, sy);
      }
      g.stroke();
      g.fillStyle = "rgba(150,185,255,0.22)";
      for (let x = -100; x <= 1100; x += step * 2)
        for (let y = -100; y <= 1100; y += step * 2) {
          const [sx, sy] = toScreen(x, y);
          if (sx < -4 || sy < -4 || sx > W + 4 || sy > H + 4) continue;
          g.fillRect(sx - 3, sy - 0.5, 6, 1);
          g.fillRect(sx - 0.5, sy - 3, 1, 6);
        }
      // Lakes: black water.
      g.fillStyle = "#02040b";
      for (const l of LAKES) {
        const [sx, sy] = toScreen(...l.at);
        g.beginPath();
        g.ellipse(sx, sy, l.r * cam.s, l.r * cam.s * 0.86, 0, 0, Math.PI * 2);
        g.fill();
      }
      // The Brazos: a dark ribbon with a faint moonlit edge.
      const river = BRAZOS.map(([x, y]) => toScreen(x, y));
      const line = (w: number, style: string, dx = 0, dy = 0) => {
        g.beginPath();
        river.forEach(([x, y], i) => (i ? g.lineTo(x + dx, y + dy) : g.moveTo(x + dx, y + dy)));
        g.lineWidth = w;
        g.strokeStyle = style;
        g.lineCap = "round";
        g.lineJoin = "round";
        g.stroke();
      };
      line(16 * cam.s, "rgba(40,90,170,0.10)");
      line(9 * cam.s, "#02040b");
      line(1, "rgba(140,190,255,0.28)", 0, -3 * cam.s);
      line(0.8, "rgba(140,190,255,0.12)", 0, 3 * cam.s);
      // Highways: layered glow strokes (cheaper than shadowBlur).
      for (const r of roads) {
        for (const [w, a] of [
          [9, 0.05],
          [4, 0.1],
          [1.4, 0.45],
        ] as const) {
          g.beginPath();
          r.pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
          g.lineWidth = w;
          g.strokeStyle = `rgba(255,190,120,${a})`;
          g.stroke();
        }
      }
    }

    function drawLights(from: number, to: number) {
      if (!lights) return;
      const g = sctx;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.globalCompositeOperation = "lighter";
      const d = lights.data;
      const k = Math.max(0.75, cam.s);
      for (let i = from; i < to; i++) {
        const o = i * LIGHT_STRIDE;
        const [x, y] = toScreen(d[o], d[o + 1]);
        if (x < -6 || y < -6 || x > W + 6 || y > H + 6) continue;
        const r = d[o + 2] * k * 2.3;
        g.globalAlpha = d[o + 4];
        g.drawImage(sprites[d[o + 3]], x - r, y - r, r * 2, r * 2);
      }
      g.globalAlpha = 1;
      g.globalCompositeOperation = "source-over";
    }

    function drawLabels() {
      const g = lctx;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      const small = W < 640;
      // City names
      for (const c of CITIES) {
        const [x, y] = toScreen(...c.at);
        const big = c.name === "Sugar Land";
        g.font = `600 ${small ? (big ? 11 : 10) : big ? 13 : 12}px ui-monospace, SFMono-Regular, Menlo, monospace`;
        if ("letterSpacing" in g) (g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "2.5px";
        const text = c.name.toUpperCase();
        const tw = g.measureText(text).width;
        let lx = x + c.label[0] * cam.s - tw / 2;
        const ly = y + c.label[1] * cam.s;
        lx = Math.max(10, Math.min(W - tw - 10, lx));
        // Leader line from label to city
        g.strokeStyle = "rgba(255,236,210,0.28)";
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(lx + tw / 2, ly + (c.label[1] < 0 ? 5 : -14));
        g.lineTo(x, y);
        g.stroke();
        g.fillStyle = "rgba(5,8,20,0.55)";
        g.fillRect(lx - 6, ly - 12, tw + 12, 18);
        g.fillStyle = big ? "#fff1dc" : "rgba(255,241,220,0.86)";
        g.fillText(text, lx, ly + 1);
      }
      if ("letterSpacing" in g) (g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "0px";
      // Highway shields
      HIGHWAYS.forEach((h, i) => {
        const r = roads[i];
        const total = r.cum[r.cum.length - 1];
        for (let t = h.labelAt; t < 1; t += 0.42) {
          const [x, y] = pointAt(r.pts, r.cum, total * t);
          if (x < 20 || y < 70 || x > W - 30 || y > H - 20) continue;
          g.font = `700 ${small ? 9 : 10}px ui-monospace, SFMono-Regular, Menlo, monospace`;
          const tw = g.measureText(h.name).width;
          g.fillStyle = "#0b1230";
          g.strokeStyle = "rgba(255,200,140,0.6)";
          g.beginPath();
          g.roundRect(x - tw / 2 - 5, y - 8, tw + 10, 15, 4);
          g.fill();
          g.stroke();
          g.fillStyle = "rgba(255,220,180,0.95)";
          g.fillText(h.name, x - tw / 2, y + 3);
          break;
        }
      });
      // River and Houston
      g.font = `italic 500 ${small ? 9 : 10}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      if ("letterSpacing" in g) (g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "3px";
      const ri = Math.floor(BRAZOS.length * 0.47);
      const [rx, ry] = toScreen(...BRAZOS[ri]);
      const [rx2, ry2] = toScreen(...BRAZOS[ri + 6]);
      g.save();
      g.translate(rx, ry + 12 * cam.s);
      g.rotate(Math.atan2(ry2 - ry, rx2 - rx));
      g.fillStyle = "rgba(150,195,255,0.55)";
      g.fillText("BRAZOS RIVER", 0, 0);
      g.restore();
      const [hx, hy] = toScreen(905, 205);
      if (hx < W - 20 && hy > 60) {
        g.fillStyle = "rgba(255,230,200,0.5)";
        g.fillText("HOUSTON \u2197", Math.min(hx, W - 92), hy);
      }
      if ("letterSpacing" in g) (g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "0px";
    }

    function pickCallers() {
      if (!lights) return;
      callers = [];
      twinkles = [];
      const d = lights.data;
      for (let i = 0; i < lights.count; i += 7) {
        const o = i * LIGHT_STRIDE;
        const [x, y] = toScreen(d[o], d[o + 1]);
        if (x < 8 || y < 8 || x > W - 8 || y > H - 8) continue;
        if (d[o + 3] !== 3) callers.push([x, y]);
        if (twinkles.length < 70 && R() < 0.02) twinkles.push({ x, y, r: 1 + R() * 1.6, ph: R() * 6.28, w: 1 + R() * 2.5 });
      }
    }

    function spawn(now: number, from?: Pt) {
      if (!callers.length) return;
      const sg = !from && R() < 0.28;
      let shop = SPICE_GARDEN;
      let x0: number;
      let y0: number;
      if (from) {
        [x0, y0] = from;
        let best = Infinity;
        SHOPS.forEach((s, i) => {
          const [sx, sy] = toScreen(...s.at);
          const dd = Math.hypot(sx - x0, sy - y0);
          if (dd < best && dd > 18 && !calls.some((c) => c.shop === i)) {
            best = dd;
            shop = i;
          }
        });
      } else {
        const busy = new Set(calls.map((c) => c.shop));
        if (busy.has(SPICE_GARDEN) || !sg) {
          const free = SHOPS.map((_, i) => i).filter((i) => !busy.has(i));
          if (!free.length) return;
          shop = free[Math.floor(R() * free.length)];
        }
        const [sx, sy] = toScreen(...SHOPS[shop].at);
        let tries = 0;
        do {
          [x0, y0] = callers[Math.floor(R() * callers.length)];
          tries++;
        } while (tries < 30 && (Math.hypot(x0 - sx, y0 - sy) > 260 * cam.s || Math.hypot(x0 - sx, y0 - sy) < 50 * cam.s));
      }
      const [x1, y1] = toScreen(...SHOPS[shop].at);
      const dist = Math.hypot(x1 - x0, y1 - y0);
      const lang = sg && R() < 0.4 ? "hi" : CODES[Math.floor(R() * CODES.length)];
      calls.push({ shop, x0, y0, x1, y1, cx: (x0 + x1) / 2, cy: Math.min(y0, y1) - dist * 0.45 - 10, lang, t0: now, told: false });
    }

    function drawCall(g: CanvasRenderingContext2D, c: Call, now: number, live: boolean) {
      const e = now - c.t0;
      const [lr, lg, lb] = LANG_RGB[c.lang];
      const lang = `${lr},${lg},${lb}`;
      // Caller: a small home light with a ring.
      g.fillStyle = "rgba(255,255,255,0.95)";
      g.beginPath();
      g.arc(c.x0, c.y0, 1.8, 0, Math.PI * 2);
      g.fill();
      if (e < TRAVEL) {
        const rr = 3 + (e / TRAVEL) * 12;
        g.strokeStyle = `rgba(255,255,255,${0.6 * (1 - e / TRAVEL)})`;
        g.lineWidth = 1;
        g.beginPath();
        g.arc(c.x0, c.y0, rr, 0, Math.PI * 2);
        g.stroke();
      }
      const strokeCurve = (a: number, b: number, width: number, style: string | CanvasGradient) => {
        g.beginPath();
        const n = 22;
        for (let i = 0; i <= n; i++) {
          const [x, y] = bez(c, a + ((b - a) * i) / n);
          if (i) g.lineTo(x, y);
          else g.moveTo(x, y);
        }
        g.lineWidth = width;
        g.strokeStyle = style;
        g.stroke();
      };
      if (e < TRAVEL) {
        const head = ease(e / TRAVEL);
        const tail = Math.max(0, head - 0.5);
        const [tx, ty] = bez(c, tail);
        const [hx, hy] = bez(c, head);
        const grd = g.createLinearGradient(tx, ty, hx, hy);
        grd.addColorStop(0, "rgba(255,240,225,0)");
        grd.addColorStop(1, "rgba(255,240,225,0.95)");
        strokeCurve(tail, head, 1.6, grd);
        const grd2 = g.createLinearGradient(tx, ty, hx, hy);
        grd2.addColorStop(0, `rgba(${lang},0)`);
        grd2.addColorStop(1, `rgba(${lang},0.35)`);
        strokeCurve(tail, head, 6, grd2);
        g.drawImage(langSprites[c.lang]!, hx - 9, hy - 9, 18, 18);
        return;
      }
      const ringE = e - TRAVEL;
      if (ringE < RING) {
        // Ringing, unanswered: red pulses at the shop.
        strokeCurve(0, 1, 1, "rgba(255,80,80,0.22)");
        for (let k = 0; k < 2; k++) {
          const p = (ringE - k * 520) / 700;
          if (p < 0 || p > 1) continue;
          g.strokeStyle = `rgba(255,70,70,${(1 - p) * 0.95})`;
          g.lineWidth = 1.6;
          g.beginPath();
          g.arc(c.x1, c.y1, 6 + p * 22, 0, Math.PI * 2);
          g.stroke();
        }
        return;
      }
      const ae = ringE - RING;
      if (live && !c.told) {
        c.told = true;
        shopLit[c.shop] = { until: now + HOLD, lang: c.lang };
        const s = SHOPS[c.shop];
        window.dispatchEvent(new CustomEvent<AnsweredDetail>("cb:answered", { detail: { lang: c.lang, kind: s.kind, city: s.city, name: s.name } }));
      }
      const fade = ae < HOLD ? 1 : 1 - (ae - HOLD) / FADE;
      // Answered: the whole arc glows in the caller's language colour.
      strokeCurve(0, 1, 12, `rgba(${lang},${0.1 * fade})`);
      strokeCurve(0, 1, 5, `rgba(${lang},${0.22 * fade})`);
      strokeCurve(0, 1, 2, `rgba(${lang},${0.95 * fade})`);
      // The reply travelling back to the caller.
      const back = clamp01(ae / 900);
      if (back < 1) {
        const [bx, by] = bez(c, 1 - ease(back));
        g.drawImage(langSprites[c.lang]!, bx - 11, by - 11, 22, 22);
      }
      const burst = clamp01(ae / 700);
      if (burst < 1) {
        g.strokeStyle = `rgba(${lang},${1 - burst})`;
        g.lineWidth = 2;
        g.beginPath();
        g.arc(c.x1, c.y1, 6 + burst * 34, 0, Math.PI * 2);
        g.stroke();
      }
    }

    function pill(g: CanvasRenderingContext2D, x: number, y: number, text: string, sub: string | null, rgb: string, alpha: number) {
      if (alpha <= 0.01) return;
      g.save();
      g.globalCompositeOperation = "source-over";
      g.globalAlpha = alpha;
      const small = W < 640;
      g.font = `700 ${small ? 12 : 13}px ui-sans-serif, system-ui, -apple-system, "Segoe UI", "Noto Sans", "Noto Sans Devanagari", "Noto Naskh Arabic", "PingFang SC", "Noto Sans SC", sans-serif`;
      const tw = g.measureText(text).width;
      let sw = 0;
      if (sub) {
        g.font = `600 ${small ? 8 : 9}px ui-monospace, SFMono-Regular, Menlo, monospace`;
        sw = g.measureText(sub).width + 8;
      }
      const w = tw + sw + 18;
      let bx = x - w / 2;
      bx = Math.max(6, Math.min(W - w - 6, bx));
      g.fillStyle = "rgba(6,9,24,0.88)";
      g.strokeStyle = `rgba(${rgb},0.9)`;
      g.lineWidth = 1;
      g.beginPath();
      g.roundRect(bx, y - 12, w, 22, 11);
      g.fill();
      g.stroke();
      g.fillStyle = `rgb(${rgb})`;
      g.font = `700 ${small ? 12 : 13}px ui-sans-serif, system-ui, -apple-system, "Segoe UI", "Noto Sans", "Noto Sans Devanagari", "Noto Naskh Arabic", "PingFang SC", "Noto Sans SC", sans-serif`;
      g.fillText(text, bx + 9, y + 4);
      if (sub) {
        g.font = `600 ${small ? 8 : 9}px ui-monospace, SFMono-Regular, Menlo, monospace`;
        g.fillStyle = "rgba(235,240,255,0.75)";
        g.fillText(sub, bx + 9 + tw + 8, y + 3);
      }
      g.restore();
    }

    function drawPins(g: CanvasRenderingContext2D, now: number) {
      const small = W < 640;
      SHOPS.forEach((s, i) => {
        const [x, y] = toScreen(...s.at);
        const sg = i === SPICE_GARDEN;
        const lit = shopLit[i].until > now;
        const size = (sg ? 17 : 13) * (small ? 0.9 : 1);
        const rgb = lit ? LANG_RGB[shopLit[i].lang].join(",") : sg ? "255,170,80" : "190,210,255";
        if (sg) {
          // Radar ping around Spice Garden.
          const p = ((now / 2600) % 1 + 1) % 1;
          g.strokeStyle = `rgba(255,170,80,${0.5 * (1 - p)})`;
          g.lineWidth = 1;
          g.beginPath();
          g.arc(x, y, 10 + p * 46, 0, Math.PI * 2);
          g.stroke();
        }
        if (lit || sg) g.drawImage(langSprites[lit ? shopLit[i].lang : "hi"]!, x - size * 1.4, y - size * 1.4, size * 2.8, size * 2.8);
        g.fillStyle = "rgba(7,10,26,0.92)";
        g.strokeStyle = `rgba(${rgb},${lit || sg ? 1 : 0.55})`;
        g.lineWidth = 1.2;
        g.beginPath();
        g.roundRect(x - size / 2, y - size / 2, size, size, size * 0.3);
        g.fill();
        g.stroke();
        g.save();
        g.translate(x - size * 0.34, y - size * 0.34);
        g.scale((size * 0.68) / 24, (size * 0.68) / 24);
        g.strokeStyle = `rgb(${rgb})`;
        g.lineWidth = 2.2;
        g.lineCap = "round";
        g.lineJoin = "round";
        g.stroke(icon(s.kind));
        g.restore();
        if (sg) {
          g.font = `700 ${small ? 9 : 10}px ui-monospace, SFMono-Regular, Menlo, monospace`;
          const t = "SPICE GARDEN";
          const tw = g.measureText(t).width;
          g.fillStyle = "rgba(255,200,140,0.95)";
          g.fillText(t, x - tw / 2, y + size / 2 + 13);
        }
      });
    }

    function frame(now: number, live = true) {
      const g = dctx;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      if (!started) started = now;
      g.globalCompositeOperation = "lighter";
      // Traffic: warm headlights one way, red taillights the other.
      for (const car of cars) {
        const r = roads[car.road];
        const d = live ? car.d + ((now - started) / 1000) * car.v * car.dir : car.d;
        const [x, y, tx, ty] = pointAt(r.pts, r.cum, d);
        const off = car.dir * 1.8;
        const px = x - ty * off;
        const py = y + tx * off;
        g.fillStyle = car.dir > 0 ? "rgba(255,244,220,0.95)" : "rgba(255,60,60,0.95)";
        g.fillRect(px - 0.9, py - 0.9, 1.8, 1.8);
        g.fillStyle = car.dir > 0 ? "rgba(255,230,190,0.25)" : "rgba(255,60,60,0.25)";
        g.fillRect(px - tx * car.dir * 4 - 0.8, py - ty * car.dir * 4 - 0.8, 1.6, 1.6);
      }
      for (const t of twinkles) {
        const a = 0.5 + 0.5 * Math.sin((now / 1000) * t.w + t.ph);
        g.globalAlpha = a * 0.8;
        g.drawImage(sprites[1], t.x - t.r * 3, t.y - t.r * 3, t.r * 6, t.r * 6);
      }
      g.globalAlpha = 1;
      for (const c of calls) drawCall(g, c, now, live);
      g.globalCompositeOperation = "source-over";
      drawPins(g, now);
      // Labels drawn on top of pins for legibility.
      for (const c of calls) {
        const e = now - c.t0;
        if (e > TRAVEL + RING) {
          const ae = e - TRAVEL - RING;
          const fade = ae < HOLD ? 1 : 1 - (ae - HOLD) / FADE;
          const rise = ease(clamp01(ae / 600));
          pill(g, c.x1, c.y1 - 22 - rise * 14, NATIVE[c.lang], "ANSWERED", LANG_RGB[c.lang].join(","), fade * Math.min(1, 0.3 + rise));
        } else if (e > TRAVEL + 500) pill(g, c.x1, c.y1 - 22, "MISSED?", null, "255,90,90", 1);
      }
    }

    function loop(now: number) {
      raf = 0;
      if (!visible || document.hidden) return;
      if (stage?.dataset.cover === "1") {
        raf = requestAnimationFrame(loop);
        return;
      }
      calls = calls.filter((c) => now - c.t0 < LIFE);
      if (now > nextSpawn && calls.length < (W < 640 ? 6 : 10)) {
        spawn(now);
        nextSpawn = now + (W < 640 ? 620 : 420) + R() * 600;
      }
      frame(now);
      raf = requestAnimationFrame(loop);
    }
    const start = () => {
      if (!raf && !reduced && lights) raf = requestAnimationFrame(loop);
    };

    function frozen() {
      // Reduced motion: one beautiful still, mid-moment.
      const now = 100000;
      started = now;
      calls = [];
      const plan: [number, number][] = [
        [SPICE_GARDEN, TRAVEL + RING + 900],
        [4, TRAVEL + RING + 1400],
        [9, TRAVEL + RING + 1100],
        [6, TRAVEL * 0.7],
        [7, TRAVEL + RING + 600],
        [2, TRAVEL + 700],
      ];
      const langs: LanguageCode[] = ["hi", "es", "ur", "vi", "zh", "en"];
      plan.forEach(([shop, age], i) => {
        const [x1, y1] = toScreen(...SHOPS[shop].at);
        const pick = callers.filter(([x, y]) => Math.abs(x - x1) > 70 * cam.s && Math.hypot(x - x1, y - y1) < 230 * cam.s);
        const [x0, y0] = pick[Math.floor(pick.length * ((i * 0.37 + 0.13) % 1))] ?? [x1 - 60, y1 + 40];
        const dist = Math.hypot(x1 - x0, y1 - y0);
        calls.push({ shop, x0, y0, x1, y1, cx: (x0 + x1) / 2, cy: Math.min(y0, y1) - dist * 0.45 - 10, lang: langs[i], t0: now - age, told: true });
        if (age > TRAVEL + RING) shopLit[shop] = { until: now + 1, lang: langs[i] };
      });
      frame(now, false);
    }

    function renderAll(animate: boolean) {
      revealCancel?.();
      drawStaticBase();
      if (!lights) return;
      pickCallers();
      const total = lights.count;
      if (!animate) {
        drawLights(0, total);
        drawLabels();
        if (reduced) frozen();
        else start();
        return;
      }
      // Dusk: the county switches on, city cores first.
      let i = 0;
      let alive = true;
      revealCancel = () => (alive = false);
      const chunk = Math.ceil(total / 36);
      const step = () => {
        if (!alive) return;
        drawLights(i, Math.min(total, i + chunk));
        i += chunk;
        if (i < total) requestAnimationFrame(step);
        else drawLabels();
      };
      requestAnimationFrame(step);
      start();
    }

    setup();
    drawStaticBase();
    let cancelBuild: (() => void) | null = null;
    const kick = () => {
      cancelBuild = runSliced(buildLights(), 6, (l) => {
        lights = l;
        wrap.dataset.ready = "1";
        renderAll(!reduced);
      });
    };
    const idle = "requestIdleCallback" in window;
    const kickId = idle ? window.requestIdleCallback(kick, { timeout: 600 }) : window.setTimeout(kick, 120);

    let lastW = W;
    let lastH = H;
    let rt = 0;
    const ro = new ResizeObserver(() => {
      window.clearTimeout(rt);
      rt = window.setTimeout(() => {
        const r = wrap.getBoundingClientRect();
        if (Math.abs(r.width - lastW) < 2 && Math.abs(r.height - lastH) < 140) return;
        setup();
        lastW = W;
        lastH = H;
        shopLit = SHOPS.map(() => ({ until: 0, lang: "en" }));
        renderAll(false);
      }, 180);
    });
    ro.observe(wrap);

    const io = new IntersectionObserver(([en]) => {
      visible = en.isIntersecting;
      if (visible) start();
    });
    io.observe(wrap);
    const onVis = () => {
      if (!document.hidden) start();
    };
    document.addEventListener("visibilitychange", onVis);

    // Tap or click the map to place a call yourself.
    const onDown = (ev: PointerEvent) => {
      if (reduced || !lights) return;
      const r = wrap.getBoundingClientRect();
      spawn(performance.now(), [ev.clientX - r.left, ev.clientY - r.top]);
      start();
    };
    wrap.addEventListener("pointerdown", onDown);

    return () => {
      cancelAnimationFrame(raf);
      revealCancel?.();
      cancelBuild?.();
      if (idle) window.cancelIdleCallback(kickId);
      else window.clearTimeout(kickId);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      wrap.removeEventListener("pointerdown", onDown);
    };
  }, []);

  return (
    <div ref={wrapRef} className="cb-map" aria-hidden="true">
      <canvas ref={staticRef} className="cb-map-layer cb-map-static" />
      <canvas ref={labelRef} className="cb-map-layer cb-map-labels" />
      <canvas ref={dynRef} className="cb-map-layer cb-map-dyn" />
    </div>
  );
}

function rgbHex([r, g, b]: [number, number, number]) {
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}
