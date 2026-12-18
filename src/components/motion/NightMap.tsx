"use client";

import { useEffect, useImperativeHandle, useRef, type Ref } from "react";
import type { LanguageCode } from "@/lib/options";
import { LANG_CODES, LANG_HEX, langOf, rgbOf } from "@/components/ui/languages";
import { whenIdle } from "./hooks";
import s from "./motion.module.css";
import {
  BRAZOS,
  CITIES,
  HIGHWAYS,
  LAKES,
  LIGHT_COLORS,
  LIGHT_STRIDE,
  SHOPS,
  buildLights,
  measure,
  pointAt,
  rng,
  runSliced,
  type Lights,
  type Pt,
  type ShopKind,
} from "./night-map-data";

// The calm night map: Fort Bend through a window. Lights switch on once,
// a few cars drift on the highways, and now and then a call arcs into a shop.
// The page can drive one "focus" call (the hero's call card does), so the arc
// on the map rings, goes red, and lights up in the caller's language in sync.
//
// Decorative only (aria-hidden): whatever it shows must also be said in text.

export type ShopRef = "spice-garden" | "salon" | "auto-shop" | "tutoring" | number;
export type CallPhase = "ring" | "missed" | "live" | "ended";
export type FocusState = {
  /** Change the key to start a new call. Same key + new phase/lang updates it. */
  key: string;
  shop: ShopRef;
  phase: CallPhase;
  lang: LanguageCode;
  /** Shown on the HTML label at the pin, e.g. "Spice Garden". */
  label?: string;
};
export type NightMapHandle = {
  /** One-shot: a call arcs into `shop`, rings, and is answered in `lang`. */
  landCall: (lang: LanguageCode, opts?: { shop?: ShopRef; ringMs?: number }) => void;
  /** Drive the focus call (see FocusState). Pass null to let it fade. */
  setFocus: (state: FocusState | null) => void;
};

const SHOP_INDEX: Record<Exclude<ShopRef, number>, number> = {
  "spice-garden": 0,
  salon: 1,
  tutoring: 2,
  "auto-shop": 3,
};
const shopIndex = (r: ShopRef) => (typeof r === "number" ? r : SHOP_INDEX[r]);
// The neighbourhood the camera frames: the four Sugar Land demo shops.
const ANCHOR: Pt = [566, 441];

const TRAVEL = 900;
const AMB_RING = 1300;
const AMB_HOLD = 2600;
const FADE = 900;

type Arc = {
  shop: number;
  x0: number;
  y0: number;
  cx: number;
  cy: number;
  x1: number;
  y1: number;
  /** Origin in map units, so arcs survive a resize. */
  o: Pt;
  lang: LanguageCode;
  t0: number;
  phase: CallPhase;
  phaseT: number;
  langT: number;
  fadeT: number;
  focus: boolean;
  /** Ambient/one-shot arcs advance on their own clock. */
  auto?: { ringMs: number; answerLang: LanguageCode };
  alpha: number;
};

type Cam = { s: number; ox: number; oy: number };

let lightsCache: Lights | null = null;

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);

const ICON_D: Record<ShopKind, string> = {
  restaurant: "M4 12h16a8 8 0 0 1-16 0z M9 3.5c-1.2 1.4 1.2 2.6 0 4.5 M15 3.5c-1.2 1.4 1.2 2.6 0 4.5",
  salon:
    "M7 7m-2.6 0a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0-5.2 0 M7 17m-2.6 0a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0-5.2 0 M9.2 8.6L20 18 M9.2 15.4L20 6",
  auto: "M16.5 3.5a4.5 4.5 0 0 0-4.2 6.1L4 17.9 6.1 20l8.3-8.3a4.5 4.5 0 0 0 6.1-4.2l-2.6 2.6-2.4-.6-.6-2.4z",
  tutoring: "M2 9.5 12 4.5l10 5-10 5z M6.5 11.8v4.4c3 2.2 8 2.2 11 0v-4.4",
};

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

export function NightMap({
  ref,
  className,
  focus = { x: 0.6, y: 0.62 },
  focusMobile = { x: 0.7, y: 0.34 },
  zoom = 1,
  zoomMobile = 1,
  ambient = true,
  cities = true,
  label = true,
  stillLang = "hi",
  from = [60, 170],
  fromMobile = [120, 200],
  labelSide,
  labelBounds,
}: {
  ref?: Ref<NightMapHandle>;
  className?: string;
  /** Where the Sugar Land demo shops sit, as fractions of the map box (wide screens). */
  focus?: { x: number; y: number };
  /** Same, for tall screens (portrait phones). */
  focusMobile?: { x: number; y: number };
  /** Scale on wide screens (1 = the Sugar Land neighbourhood fills the view). */
  zoom?: number;
  zoomMobile?: number;
  /** Occasional background calls into other shops. */
  ambient?: boolean;
  /** Faint city names (Latin only, drawn on canvas). */
  cities?: boolean;
  /** HTML label at the focus pin (name + language chip). */
  label?: boolean;
  /** Language of the answered call in the reduced-motion still. */
  stillLang?: LanguageCode;
  /** Directions focus calls come from, [min, max] degrees on screen (0 = right, 90 = below). Keep arcs off your text. */
  from?: [number, number];
  fromMobile?: [number, number];
  /** Where the HTML label sits relative to the pin. Default: whichever side has room. */
  labelSide?: "left" | "right" | "below";
  /** With labelSide="below" on wide screens: [left, right] fractions the label must stay inside. */
  labelBounds?: [number, number];
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const staticRef = useRef<HTMLCanvasElement>(null);
  const dynRef = useRef<HTMLCanvasElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  // Commands that arrive before the effect has set the map up are queued.
  const api = useRef<NightMapHandle | null>(null);
  const queue = useRef<((h: NightMapHandle) => void)[]>([]);

  useImperativeHandle(ref, () => ({
    landCall: (lang, opts) => (api.current ? api.current.landCall(lang, opts) : queue.current.push((h) => h.landCall(lang, opts))),
    setFocus: (st) => (api.current ? api.current.setFocus(st) : queue.current.push((h) => h.setFocus(st))),
  }));

  const opts = useRef({ focus, focusMobile, zoom, zoomMobile, ambient, cities, label, stillLang, from, fromMobile, labelSide, labelBounds });
  useEffect(() => {
    opts.current = { focus, focusMobile, zoom, zoomMobile, ambient, cities, label, stillLang, from, fromMobile, labelSide, labelBounds };
  });

  useEffect(() => {
    const wrap = wrapRef.current!;
    const sc = staticRef.current!;
    const dc = dynRef.current!;
    const sctx = sc.getContext("2d")!;
    const dctx = dc.getContext("2d")!;
    const tag = labelRef.current;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const R = rng(11);

    let W = 1;
    let H = 1;
    let dpr = 1;
    let cam: Cam = { s: 1, ox: 0, oy: 0 };
    let lights: Lights | null = null;
    let sprites: HTMLCanvasElement[] = [];
    const langSprites = {} as Record<LanguageCode, HTMLCanvasElement>;
    let roads: { pts: Pt[]; cum: number[] }[] = [];
    let cars: { road: number; d: number; v: number; dir: 1 | -1 }[] = [];
    let twinkles: { x: number; y: number; r: number; ph: number; w: number }[] = [];
    let arcs: Arc[] = [];
    let focusKey = "";
    let focusLabel = "";
    let nextAmbient = 0;
    let raf = 0;
    let onScreen = true;
    let started = 0;
    let revealCancel: (() => void) | null = null;
    const icons = {} as Record<ShopKind, Path2D>;

    const toScreen = (x: number, y: number): [number, number] => [(x - ANCHOR[0]) * cam.s + cam.ox, (y - ANCHOR[1]) * cam.s + cam.oy];

    function camera() {
      const o = opts.current;
      const tall = W / H < 0.95;
      const f = tall ? o.focusMobile : o.focus;
      const sc = (tall ? o.zoomMobile : o.zoom) * (tall ? Math.max(W / 360, H / 780) : Math.max(W / 820, H / 560));
      cam = { s: sc, ox: W * f.x, oy: H * f.y };
    }

    function placeArc(a: Arc) {
      const [x0, y0] = toScreen(...a.o);
      const [x1, y1] = toScreen(...SHOPS[a.shop].at);
      const dist = Math.hypot(x1 - x0, y1 - y0);
      Object.assign(a, { x0, y0, x1, y1, cx: (x0 + x1) / 2, cy: Math.min(y0, y1) - dist * 0.42 - 8 });
    }

    function origin(shop: number, focus: boolean): Pt {
      const [sx, sy] = SHOPS[shop].at;
      // Callers come from homes around the shop, from the directions the
      // page leaves open (degrees on screen: 0 = right, 90 = below).
      const o = opts.current;
      const [a0, a1] = focus ? (W / H < 0.95 ? o.fromMobile : o.from) : [0, 360];
      const a = ((a0 + R() * (a1 - a0)) * Math.PI) / 180;
      const d = (focus ? 90 : 70) + R() * 90;
      return [sx + Math.cos(a) * d, sy + Math.sin(a) * d * 0.8];
    }

    function newArc(shop: number, lang: LanguageCode, now: number, focus: boolean, phase: CallPhase = "ring"): Arc {
      const a: Arc = {
        shop,
        o: origin(shop, focus),
        x0: 0,
        y0: 0,
        cx: 0,
        cy: 0,
        x1: 0,
        y1: 0,
        lang,
        t0: phase === "ring" ? now : now - TRAVEL,
        phase,
        phaseT: now,
        langT: phase === "live" || phase === "ended" ? now : -1e9,
        fadeT: 0,
        focus,
        alpha: focus ? 1 : 0.5,
      };
      placeArc(a);
      return a;
    }

    function setup() {
      const r = wrap.getBoundingClientRect();
      W = Math.max(1, Math.round(r.width));
      H = Math.max(1, Math.round(r.height));
      // A background can be a little soft: cap the pixel ratio at 1.5.
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      for (const c of [sc, dc]) {
        c.width = Math.round(W * dpr);
        c.height = Math.round(H * dpr);
      }
      camera();
      if (!sprites.length) {
        sprites = LIGHT_COLORS.map((c) => sprite(c));
        for (const code of LANG_CODES) langSprites[code] = sprite(LANG_HEX[code]);
        (Object.keys(ICON_D) as ShopKind[]).forEach((k) => (icons[k] = new Path2D(ICON_D[k])));
      }
      roads = HIGHWAYS.map((h) => {
        const pts = h.pts.map(([x, y]) => toScreen(x, y) as Pt);
        return { pts, cum: measure(pts) };
      });
      cars = [];
      roads.forEach((rd, i) => {
        const len = rd.cum[rd.cum.length - 1];
        const n = Math.round(len / 90);
        for (let k = 0; k < n; k++) cars.push({ road: i, d: R() * len, v: 18 + R() * 22, dir: R() < 0.5 ? 1 : -1 });
      });
      for (const a of arcs) placeArc(a);
      placeLabel();
    }

    function drawBase() {
      const g = sctx;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      for (const l of LAKES) {
        const [x, y] = toScreen(...l.at);
        g.fillStyle = "#020309";
        g.beginPath();
        g.ellipse(x, y, l.r * cam.s, l.r * cam.s * 0.86, 0, 0, Math.PI * 2);
        g.fill();
      }
      const river = BRAZOS.map(([x, y]) => toScreen(x, y));
      const line = (w: number, style: string, dy = 0) => {
        g.beginPath();
        river.forEach(([x, y], i) => (i ? g.lineTo(x, y + dy) : g.moveTo(x, y + dy)));
        g.lineWidth = w;
        g.strokeStyle = style;
        g.lineCap = "round";
        g.lineJoin = "round";
        g.stroke();
      };
      line(18 * cam.s, "rgba(60,90,190,0.07)");
      line(9 * cam.s, "#020309");
      line(1, "rgba(140,170,255,0.22)", -3 * cam.s);
      for (const rd of roads) {
        for (const [w, a] of [
          [8, 0.035],
          [1.2, 0.3],
        ] as const) {
          g.beginPath();
          rd.pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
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
      const k = Math.min(1.35, Math.max(0.8, cam.s));
      for (let i = from; i < to; i++) {
        const o = i * LIGHT_STRIDE;
        const [x, y] = toScreen(d[o], d[o + 1]);
        if (x < -6 || y < -6 || x > W + 6 || y > H + 6) continue;
        const r = d[o + 2] * k * 2.2;
        g.globalAlpha = d[o + 4] * 0.85;
        g.drawImage(sprites[d[o + 3]], x - r, y - r, r * 2, r * 2);
      }
      g.globalAlpha = 1;
      g.globalCompositeOperation = "source-over";
    }

    function drawCities() {
      if (!opts.current.cities) return;
      const g = sctx;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.font = `600 ${W < 640 ? 9 : 10}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      const ls = "letterSpacing" in g;
      if (ls) (g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "3px";
      for (const c of CITIES) {
        const [x, y] = toScreen(...c.at);
        const text = c.name.toUpperCase();
        const tw = g.measureText(text).width;
        const lx = x + c.label[0] * cam.s * 0.8 - tw / 2;
        const ly = y + c.label[1] * cam.s * 0.8;
        if (lx < 8 || lx + tw > W - 8 || ly < 70 || ly > H - 20) continue;
        // On wide screens the left side is for the page's text.
        if (W / H >= 0.95 && lx < W * 0.42) continue;
        g.fillStyle = "rgba(255,236,214,0.34)";
        g.fillText(text, lx, ly);
      }
      if (ls) (g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "0px";
    }

    function pickTwinkles() {
      twinkles = [];
      if (!lights) return;
      const d = lights.data;
      for (let i = 0; i < lights.count && twinkles.length < 26; i += 13) {
        const o = i * LIGHT_STRIDE;
        const [x, y] = toScreen(d[o], d[o + 1]);
        if (x < 8 || y < 8 || x > W - 8 || y > H - 8) continue;
        if (R() < 0.08) twinkles.push({ x, y, r: 1 + R() * 1.4, ph: R() * 6.28, w: 0.8 + R() * 2 });
      }
    }

    function bez(a: Arc, t: number): [number, number] {
      const u = 1 - t;
      return [u * u * a.x0 + 2 * u * t * a.cx + t * t * a.x1, u * u * a.y0 + 2 * u * t * a.cy + t * t * a.y1];
    }

    function curve(g: CanvasRenderingContext2D, a: Arc, from: number, to: number, width: number, style: string | CanvasGradient) {
      g.beginPath();
      const n = 24;
      for (let i = 0; i <= n; i++) {
        const [x, y] = bez(a, from + ((to - from) * i) / n);
        if (i) g.lineTo(x, y);
        else g.moveTo(x, y);
      }
      g.lineWidth = width;
      g.strokeStyle = style;
      g.stroke();
    }

    function drawArc(g: CanvasRenderingContext2D, a: Arc, now: number) {
      const fade = a.fadeT ? 1 - clamp01((now - a.fadeT) / FADE) : 1;
      const A = a.alpha * fade;
      if (A <= 0.01) return;
      const e = now - a.t0;
      const thin = a.focus ? 1 : 0.7;
      // The caller's home.
      g.fillStyle = `rgba(255,255,255,${0.9 * A})`;
      g.beginPath();
      g.arc(a.x0, a.y0, 1.7, 0, Math.PI * 2);
      g.fill();
      if (e < TRAVEL) {
        const head = ease(e / TRAVEL);
        const tail = Math.max(0, head - 0.55);
        const [tx, ty] = bez(a, tail);
        const [hx, hy] = bez(a, head);
        const grd = g.createLinearGradient(tx, ty, hx, hy);
        grd.addColorStop(0, "rgba(255,236,210,0)");
        grd.addColorStop(1, `rgba(255,236,210,${0.95 * A})`);
        curve(g, a, tail, head, 1.6 * thin, grd);
        g.globalAlpha = A;
        g.drawImage(sprites[1], hx - 9, hy - 9, 18, 18);
        g.globalAlpha = 1;
        const rr = 3 + (e / TRAVEL) * 12;
        g.strokeStyle = `rgba(255,255,255,${0.55 * (1 - e / TRAVEL) * A})`;
        g.lineWidth = 1;
        g.beginPath();
        g.arc(a.x0, a.y0, rr, 0, Math.PI * 2);
        g.stroke();
        return;
      }
      if (a.phase === "ring" || a.phase === "missed") {
        const missed = a.phase === "missed";
        const rgb = missed ? "255,77,106" : "255,181,71";
        curve(g, a, 0, 1, 1.1 * thin, `rgba(${rgb},${0.3 * A})`);
        const period = missed ? 520 : 720;
        const pe = now - (missed ? a.phaseT : a.t0 + TRAVEL);
        for (let k = 0; k < 2; k++) {
          const p = ((pe - k * period * 0.5) % period) / period;
          if (pe - k * period * 0.5 < 0) continue;
          g.strokeStyle = `rgba(${rgb},${(1 - p) * 0.9 * A})`;
          g.lineWidth = 1.5;
          g.beginPath();
          g.arc(a.x1, a.y1, 7 + p * (missed ? 26 : 20), 0, Math.PI * 2);
          g.stroke();
        }
        return;
      }
      // Answered: the arc glows in the language colour.
      const [r, gg, b] = rgbOf(LANG_HEX[a.lang]);
      const c = `${r},${gg},${b}`;
      const since = now - a.langT;
      const settle = a.phase === "ended" ? 0.75 : 1;
      curve(g, a, 0, 1, 11 * thin, `rgba(${c},${0.07 * A * settle})`);
      curve(g, a, 0, 1, 4.5 * thin, `rgba(${c},${0.18 * A * settle})`);
      curve(g, a, 0, 1, 1.8 * thin, `rgba(${c},${0.95 * A * settle})`);
      // The reply travelling back to the caller, then a pulse running along the arc.
      const back = clamp01(since / 1000);
      if (back < 1) {
        const [bx, by] = bez(a, 1 - ease(back));
        g.globalAlpha = A;
        g.drawImage(langSprites[a.lang], bx - 11, by - 11, 22, 22);
        g.globalAlpha = 1;
      } else if (a.focus && a.phase === "live") {
        const p = ((now - a.langT) % 2400) / 2400;
        const [px, py] = bez(a, p);
        g.globalAlpha = 0.7 * A;
        g.drawImage(langSprites[a.lang], px - 7, py - 7, 14, 14);
        g.globalAlpha = 1;
      }
      const burst = clamp01(since / 800);
      if (burst < 1) {
        g.strokeStyle = `rgba(${c},${(1 - burst) * A})`;
        g.lineWidth = 2;
        g.beginPath();
        g.arc(a.x1, a.y1, 6 + ease(burst) * (a.focus ? 44 : 26), 0, Math.PI * 2);
        g.stroke();
      }
    }

    function drawPins(g: CanvasRenderingContext2D, now: number) {
      const small = W < 640;
      const focusArc = arcs.find((a) => a.focus && !a.fadeT);
      SHOPS.forEach((shop, i) => {
        const [x, y] = toScreen(...shop.at);
        if (x < -20 || y < -20 || x > W + 20 || y > H + 20) return;
        const arc = arcs.find((a) => a.shop === i && !a.fadeT && now - a.t0 > TRAVEL);
        const isFocus = focusArc?.shop === i;
        const demo = i < 4;
        if (!demo && !arc) {
          g.fillStyle = "rgba(190,205,255,0.35)";
          g.fillRect(x - 1.5, y - 1.5, 3, 3);
          return;
        }
        let rgb = "190,205,255";
        if (arc) {
          rgb =
            arc.phase === "ring"
              ? "255,181,71"
              : arc.phase === "missed"
                ? "255,77,106"
                : rgbOf(LANG_HEX[arc.lang]).join(",");
        }
        const size = (isFocus ? 17 : 12) * (small ? 0.9 : 1);
        if (isFocus) {
          const p = (now / 2600) % 1;
          g.strokeStyle = `rgba(${rgb},${0.45 * (1 - p)})`;
          g.lineWidth = 1;
          g.beginPath();
          g.arc(x, y, 10 + p * 40, 0, Math.PI * 2);
          g.stroke();
        }
        if (arc && arc.phase !== "ring" && arc.phase !== "missed") {
          g.globalAlpha = isFocus ? 1 : 0.7;
          g.drawImage(langSprites[arc.lang], x - size * 1.5, y - size * 1.5, size * 3, size * 3);
          g.globalAlpha = 1;
        }
        g.fillStyle = "rgba(7,9,18,0.92)";
        g.strokeStyle = `rgba(${rgb},${arc || isFocus ? 1 : 0.45})`;
        g.lineWidth = 1.2;
        g.beginPath();
        g.roundRect(x - size / 2, y - size / 2, size, size, size * 0.3);
        g.fill();
        g.stroke();
        g.save();
        g.translate(x - size * 0.34, y - size * 0.34);
        g.scale((size * 0.68) / 24, (size * 0.68) / 24);
        g.strokeStyle = `rgba(${rgb},${arc || isFocus ? 1 : 0.6})`;
        g.lineWidth = 2.2;
        g.lineCap = "round";
        g.lineJoin = "round";
        g.stroke(icons[shop.kind]);
        g.restore();
      });
    }

    function frame(now: number, live = true) {
      const g = dctx;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      if (!started) started = now;
      g.globalCompositeOperation = "lighter";
      const t = (now - started) / 1000;
      for (const car of cars) {
        const rd = roads[car.road];
        const [x, y, tx, ty] = pointAt(rd.pts, rd.cum, car.d + (live ? t * car.v * car.dir : 0));
        const off = car.dir * 1.8;
        const px = x - ty * off;
        const py = y + tx * off;
        g.fillStyle = car.dir > 0 ? "rgba(255,244,220,0.85)" : "rgba(255,70,70,0.8)";
        g.fillRect(px - 0.9, py - 0.9, 1.8, 1.8);
      }
      for (const tw of twinkles) {
        g.globalAlpha = (0.5 + 0.5 * Math.sin(t * tw.w + tw.ph)) * 0.7;
        g.drawImage(sprites[1], tw.x - tw.r * 3, tw.y - tw.r * 3, tw.r * 6, tw.r * 6);
      }
      g.globalAlpha = 1;
      for (const a of arcs) drawArc(g, a, now);
      g.globalCompositeOperation = "source-over";
      drawPins(g, now);
    }

    function advance(now: number) {
      for (const a of arcs) {
        if (!a.auto || a.fadeT) continue;
        const e = now - a.t0;
        if (a.phase === "ring" && e > TRAVEL + a.auto.ringMs) {
          a.phase = "live";
          a.phaseT = now;
          a.lang = a.auto.answerLang;
          a.langT = now;
        } else if (a.phase === "live" && now - a.phaseT > AMB_HOLD) a.fadeT = now;
      }
      arcs = arcs.filter((a) => !a.fadeT || now - a.fadeT < FADE);
      if (opts.current.ambient && now > nextAmbient) {
        nextAmbient = now + 3600 + R() * 2600;
        const busy = new Set(arcs.filter((a) => !a.fadeT).map((a) => a.shop));
        const free = SHOPS.map((_, i) => i).filter((i) => !busy.has(i) && i !== 0);
        if (free.length && arcs.filter((a) => !a.focus).length < 2) {
          const shop = free[Math.floor(R() * free.length)];
          const [x, y] = toScreen(...SHOPS[shop].at);
          if (x > 0 && y > 0 && x < W && y < H) {
            const a = newArc(shop, "en", now, false);
            a.auto = { ringMs: AMB_RING, answerLang: LANG_CODES[Math.floor(R() * LANG_CODES.length)] };
            arcs.push(a);
          }
        }
      }
    }

    function loop(now: number) {
      raf = 0;
      if (!onScreen || document.hidden) return;
      advance(now);
      frame(now);
      raf = requestAnimationFrame(loop);
    }
    const start = () => {
      if (!raf && !reduced && onScreen && !document.hidden) raf = requestAnimationFrame(loop);
    };

    // ---- the HTML label at the focus pin (real text, so every script shapes correctly)
    function placeLabel() {
      if (!tag) return;
      const a = arcs.find((x) => x.focus && !x.fadeT);
      if (!a || !opts.current.label) {
        tag.dataset.show = "false";
        return;
      }
      const [px, y] = toScreen(...SHOPS[a.shop].at);
      const o = opts.current;
      const side = o.labelSide ?? (px > W * 0.62 ? "left" : "right");
      let x = px;
      if (side === "below") {
        // Keep the label inside the page's open area (labelBounds).
        const [b0, b1] = W / H < 0.95 ? [0.03, 0.97] : (o.labelBounds ?? [0.02, 0.98]);
        const half = (tag.offsetWidth || 140) / 2;
        x = Math.min(Math.max(px, b0 * W + half), b1 * W - half);
      }
      tag.style.setProperty("--x", `${Math.round(x)}px`);
      tag.style.setProperty("--y", `${Math.round(y)}px`);
      tag.dataset.side = side;
      tag.dataset.show = "true";
    }
    function writeLabel(a: Arc | undefined) {
      if (!tag) return;
      const name = tag.querySelector<HTMLElement>("[data-name]")!;
      const lang = tag.querySelector<HTMLElement>("[data-native]")!;
      const status = tag.querySelector<HTMLElement>("[data-status]")!;
      if (!a) return placeLabel();
      name.textContent = focusLabel || SHOPS[a.shop].name || "";
      tag.dataset.phase = a.phase;
      if (a.phase === "ring") {
        lang.textContent = "";
        status.textContent = "Ringing";
      } else if (a.phase === "missed") {
        lang.textContent = "";
        status.textContent = "No answer";
      } else {
        const l = langOf(a.lang);
        lang.textContent = l.nativeName;
        lang.lang = l.code;
        lang.dir = l.dir;
        tag.dataset.lang = l.code;
        status.textContent = a.phase === "ended" ? "Answered" : "Answering";
      }
      placeLabel();
    }

    const handle: NightMapHandle = {
      landCall(lang, o) {
        if (reduced) return;
        const now = performance.now();
        const shop = shopIndex(o?.shop ?? "spice-garden");
        arcs.forEach((a) => a.shop === shop && !a.focus && !a.fadeT && (a.fadeT = now));
        const a = newArc(shop, "en", now, false);
        a.alpha = 0.9;
        a.auto = { ringMs: o?.ringMs ?? 1200, answerLang: lang };
        arcs.push(a);
        start();
      },
      setFocus(st) {
        if (reduced) return;
        const now = performance.now();
        const cur = arcs.find((a) => a.focus && !a.fadeT);
        if (!st) {
          if (cur) cur.fadeT = now;
          focusKey = "";
          writeLabel(undefined);
          return;
        }
        focusLabel = st.label ?? "";
        const shop = shopIndex(st.shop);
        if (!cur || st.key !== focusKey) {
          if (cur) cur.fadeT = now;
          arcs.forEach((a) => a.shop === shop && !a.fadeT && (a.fadeT = now));
          focusKey = st.key;
          const a = newArc(shop, st.lang, now, true, st.phase);
          arcs.push(a);
          writeLabel(a);
        } else {
          if (st.phase !== cur.phase) {
            cur.phase = st.phase;
            cur.phaseT = now;
            if (st.phase === "live" || st.phase === "ended") {
              if (cur.langT < 0) cur.langT = now;
            }
          }
          if (st.lang !== cur.lang) {
            cur.lang = st.lang;
            if (cur.phase === "live" || cur.phase === "ended") cur.langT = now;
          }
          writeLabel(cur);
        }
        start();
      },
    };

    function stillFrame() {
      // Reduced motion: one composed still. Spice Garden answered in
      // `stillLang`, two quieter answered calls nearby.
      const now = 100000;
      started = now;
      arcs = [];
      const sg = newArc(0, opts.current.stillLang, now, true, "ended");
      sg.langT = now - 5000;
      arcs.push(sg);
      focusKey = "still";
      focusLabel = "Spice Garden";
      for (const [shop, lang] of [
        [5, "es"],
        [7, "vi"],
      ] as const) {
        const a = newArc(shop, lang, now, false, "live");
        a.langT = now - 5000;
        arcs.push(a);
      }
      frame(now, false);
      writeLabel(sg);
    }

    function renderAll(reveal: boolean) {
      revealCancel?.();
      drawBase();
      if (!lights) return;
      pickTwinkles();
      const total = lights.count;
      if (!reveal) {
        drawLights(0, total);
        drawCities();
        if (reduced) stillFrame();
        return;
      }
      // Dusk: the county switches on, the neighbourhood around the shops first.
      let i = 0;
      let alive = true;
      revealCancel = () => (alive = false);
      const chunk = Math.ceil(total / 40);
      const step = () => {
        if (!alive) return;
        drawLights(i, Math.min(total, i + chunk));
        i += chunk;
        if (i < total) requestAnimationFrame(step);
        else drawCities();
      };
      requestAnimationFrame(step);
    }

    setup();
    api.current = handle;
    for (const fn of queue.current.splice(0)) fn(handle);

    // Build the lights once the map is near the screen and the browser is
    // idle. The result is cached for every map on the page.
    let cancelBuild: (() => void) | null = null;
    let cancelIdle: (() => void) | null = null;
    let kicked = false;
    const kick = () => {
      if (kicked) return;
      kicked = true;
      cancelIdle = whenIdle(() => {
        const done = (l: Lights) => {
          lightsCache = l;
          lights = l;
          wrap.dataset.ready = "true";
          renderAll(!reduced);
          start();
        };
        if (lightsCache) done(lightsCache);
        else cancelBuild = runSliced(buildLights(), 5, done);
      }, 1500);
    };
    const near = new IntersectionObserver(([en]) => en.isIntersecting && kick(), { rootMargin: "300px 0px" });
    near.observe(wrap);

    let lastW = W;
    let lastH = H;
    let rt = 0;
    const ro = new ResizeObserver(() => {
      window.clearTimeout(rt);
      rt = window.setTimeout(() => {
        const r = wrap.getBoundingClientRect();
        // Ignore mobile URL-bar height jitter.
        if (Math.abs(r.width - lastW) < 2 && Math.abs(r.height - lastH) < 120) return;
        setup();
        lastW = W;
        lastH = H;
        renderAll(false);
        if (!reduced) start();
      }, 160);
    });
    ro.observe(wrap);
    const io = new IntersectionObserver(([en]) => {
      onScreen = en.isIntersecting;
      if (onScreen) start();
    });
    io.observe(wrap);
    const onVis = () => !document.hidden && start();
    document.addEventListener("visibilitychange", onVis);

    return () => {
      api.current = null;
      cancelAnimationFrame(raf);
      revealCancel?.();
      cancelBuild?.();
      cancelIdle?.();
      near.disconnect();
      window.clearTimeout(rt);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  return (
    <div ref={wrapRef} className={`${s.map} ${className ?? ""}`} aria-hidden="true">
      <canvas ref={staticRef} className={s.mapLayer} />
      <canvas ref={dynRef} className={s.mapLayer} />
      <div ref={labelRef} className={s.mapTag} data-show="false">
        <span className={s.mapTagName} data-name="" />
        <span className={s.mapTagChip}>
          <i />
          <span className={s.mapTagNative} data-native="" />
          <span className={s.mapTagStatus} data-status="" />
        </span>
      </div>
    </div>
  );
}
