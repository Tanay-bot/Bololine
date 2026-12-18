// Fort Bend at Night: a stylized, hand-placed "world" for the night map.
// Nothing here traces real map data. City spots, the Brazos and the four
// highways are placed by eye on a 1000 × 1000 grid so the picture reads like
// the county from a plane window at night. Everything is seeded, so the same
// county lights up the same way on every visit.

import type { LanguageCode } from "@/lib/options";

export type Pt = readonly [number, number];

/** Small, fast, seeded PRNG (mulberry32). */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const CITIES = [
  { name: "Sugar Land", at: [560, 440] as Pt, w: 1, sigma: 78, label: [0, -64] as Pt },
  { name: "Stafford", at: [705, 330] as Pt, w: 0.75, sigma: 44, label: [8, -40] as Pt },
  { name: "Missouri City", at: [735, 560] as Pt, w: 0.9, sigma: 66, label: [16, 58] as Pt },
  { name: "Richmond", at: [300, 560] as Pt, w: 0.7, sigma: 52, label: [-26, -52] as Pt },
] as const;

/** Unlabeled glow: neighbours, Houston's edge, newer master-planned areas. */
const GLOW: { at: Pt; w: number; sigma: number }[] = [
  { at: [960, 170], w: 1.25, sigma: 150 }, // Houston, off the edge
  { at: [660, 210], w: 0.65, sigma: 70 },
  { at: [235, 615], w: 0.55, sigma: 48 },
  { at: [335, 470], w: 0.45, sigma: 42 },
  { at: [690, 720], w: 0.5, sigma: 60 },
  { at: [600, 610], w: 0.5, sigma: 46 },
  { at: [455, 360], w: 0.45, sigma: 52 },
  { at: [180, 330], w: 0.22, sigma: 70 },
  { at: [850, 420], w: 0.7, sigma: 70 },
];

export function density(x: number, y: number) {
  let d = 0;
  for (const c of CITIES) {
    const dx = x - c.at[0];
    const dy = y - c.at[1];
    d += c.w * Math.exp(-(dx * dx + dy * dy) / (2 * c.sigma * c.sigma));
  }
  for (const g of GLOW) {
    const dx = x - g.at[0];
    const dy = y - g.at[1];
    d += g.w * Math.exp(-(dx * dx + dy * dy) / (2 * g.sigma * g.sigma));
  }
  return d;
}

/** Catmull-Rom smoothing so hand-placed points become flowing curves. */
export function smooth(points: readonly Pt[], steps = 10): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const t2 = t * t;
      const t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number) =>
        0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push(points[points.length - 1]);
  return out;
}

export const BRAZOS: Pt[] = smooth(
  [
    [-60, 170],
    [40, 238],
    [96, 300],
    [150, 352],
    [184, 420],
    [238, 470],
    [262, 528],
    [316, 600],
    [372, 622],
    [420, 668],
    [478, 650],
    [530, 618],
    [578, 652],
    [596, 712],
    [652, 742],
    [690, 800],
    [672, 860],
    [720, 920],
    [770, 1000],
    [800, 1090],
  ],
  12,
);

export const HIGHWAYS: { name: string; pts: Pt[]; labelAt: number }[] = [
  {
    name: "I-69",
    labelAt: 0.18,
    pts: smooth(
      [
        [1100, 110],
        [900, 220],
        [790, 278],
        [705, 330],
        [622, 392],
        [530, 446],
        [430, 496],
        [330, 540],
        [220, 596],
        [100, 650],
        [-100, 730],
      ],
      8,
    ),
  },
  {
    name: "6",
    labelAt: 0.12,
    pts: smooth(
      [
        [612, -60],
        [604, 120],
        [592, 270],
        [584, 380],
        [610, 470],
        [668, 530],
        [722, 590],
        [790, 690],
        [850, 830],
        [900, 1080],
      ],
      8,
    ),
  },
  {
    name: "99",
    labelAt: 0.2,
    pts: smooth(
      [
        [322, -60],
        [338, 150],
        [356, 330],
        [372, 450],
        [402, 560],
        [446, 690],
        [520, 820],
        [640, 960],
        [760, 1100],
      ],
      8,
    ),
  },
  {
    name: "8",
    labelAt: 0.3,
    pts: smooth(
      [
        [862, -60],
        [868, 150],
        [884, 300],
        [912, 430],
        [980, 540],
        [1120, 600],
      ],
      8,
    ),
  },
];

export type ShopKind = "restaurant" | "salon" | "auto" | "tutoring";

export type Shop = { at: Pt; kind: ShopKind; city: string; name?: string };

export const SPICE_GARDEN = 0;

export const SHOPS: Shop[] = [
  { at: [548, 458], kind: "restaurant", city: "Sugar Land", name: "Spice Garden" },
  { at: [606, 414], kind: "salon", city: "Sugar Land" },
  { at: [512, 402], kind: "tutoring", city: "Sugar Land" },
  { at: [598, 492], kind: "auto", city: "Sugar Land" },
  { at: [716, 316], kind: "auto", city: "Stafford" },
  { at: [680, 352], kind: "restaurant", city: "Stafford" },
  { at: [746, 548], kind: "salon", city: "Missouri City" },
  { at: [706, 594], kind: "tutoring", city: "Missouri City" },
  { at: [772, 514], kind: "restaurant", city: "Missouri City" },
  { at: [296, 546], kind: "auto", city: "Richmond" },
  { at: [326, 586], kind: "restaurant", city: "Richmond" },
  { at: [272, 590], kind: "salon", city: "Richmond" },
];

export const LAKES: { at: Pt; r: number }[] = [
  { at: [584, 474], r: 11 },
  { at: [528, 424], r: 8 },
  { at: [636, 452], r: 7 },
  { at: [700, 596], r: 9 },
  { at: [470, 452], r: 6 },
];

/** Trail colour per language: one hue each, bright enough to glow on navy. */
export const LANG_COLOR: Record<LanguageCode, string> = {
  en: "#9fb6ff",
  hi: "#ff9a3c",
  ur: "#3ee6a4",
  es: "#ff5ea8",
  vi: "#ffe066",
  zh: "#4fdcff",
};

export const LANG_RGB: Record<LanguageCode, [number, number, number]> = Object.fromEntries(
  Object.entries(LANG_COLOR).map(([k, hex]) => [
    k,
    [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)],
  ]),
) as Record<LanguageCode, [number, number, number]>;

// Light palette: sodium amber, warm white LED, cool white (parking lots).
export const LIGHT_COLORS = ["#ffb04a", "#ffd9a0", "#e9efff", "#ff8a3a"] as const;

export type Lights = {
  /** x, y, size, colourIndex, alpha, revealOrder per light. */
  data: Float32Array;
  count: number;
};

const STRIDE = 6;
export const LIGHT_STRIDE = STRIDE;

/**
 * Builds every static light in the county. Runs in the browser only (from an
 * effect). It is a generator that yields often, so the caller can spread the
 * work over several short tasks and never block the main thread for long.
 */
export function* buildLights(): Generator<void, Lights, void> {
  const r = rng(20251216);
  const buf: number[] = [];
  const nearestCity = (x: number, y: number) => {
    let best = Infinity;
    for (const c of CITIES) {
      const d = Math.hypot(x - c.at[0], y - c.at[1]);
      if (d < best) best = d;
    }
    return best;
  };
  // A coarse mask of the river so no light lands in the water.
  const CELL = 3;
  const N = Math.ceil(1200 / CELL);
  const wet = new Uint8Array(N * N);
  for (let i = 0; i < BRAZOS.length - 1; i++) {
    const [ax, ay] = BRAZOS[i];
    const [bx, by] = BRAZOS[i + 1];
    const len = Math.hypot(bx - ax, by - ay);
    for (let t = 0; t <= len; t += 1.5) {
      const x = ax + ((bx - ax) * t) / len;
      const y = ay + ((by - ay) * t) / len;
      for (let gx = -3; gx <= 3; gx++)
        for (let gy = -3; gy <= 3; gy++) {
          if (gx * gx + gy * gy > 9) continue;
          const cx = Math.floor((x + 100) / CELL) + gx;
          const cy = Math.floor((y + 100) / CELL) + gy;
          if (cx >= 0 && cy >= 0 && cx < N && cy < N) wet[cy * N + cx] = 1;
        }
    }
  }
  // Reveal order: city cores first, then outwards, with a little noise.
  const push = (x: number, y: number, size: number, color: number, alpha: number) => {
    if (x < -80 || x > 1080 || y < -80 || y > 1080) return;
    if (wet[Math.floor((y + 100) / CELL) * N + Math.floor((x + 100) / CELL)]) return;
    for (const l of LAKES) if (Math.hypot(x - l.at[0], y - l.at[1]) < l.r) return;
    buf.push(x, y, size, color, alpha, nearestCity(x, y) + r() * 90);
  };

  // 1. Arterial grid, lit where the county is built up (the classic Houston
  //    suburb pattern of a one-mile grid of orange streetlights).
  const ang = (-9 * Math.PI) / 180;
  const ca = Math.cos(ang);
  const sa = Math.sin(ang);
  for (let gx = -700; gx <= 700; gx += 42) {
    yield;
    for (let s = -700; s <= 700; s += 4.2) {
      for (const [u, v] of [
        [gx + (r() - 0.5) * 0.6, s],
        [s, gx + (r() - 0.5) * 0.6],
      ]) {
        const x = 520 + u * ca - v * sa;
        const y = 480 + u * sa + v * ca;
        const d = density(x, y);
        if (d > 0.2 && r() < Math.min(1, d * 1.3)) push(x, y, 0.85 + r() * 0.5, r() < 0.82 ? 0 : 1, 0.55 + Math.min(0.4, d * 0.4));
      }
    }
  }

  // 2. Subdivisions: curving streets, loops and cul-de-sacs.
  let placed = 0;
  let tries = 0;
  while (placed < 320 && tries < 9000) {
    tries++;
    const cx = -40 + r() * 1080;
    const cy = -40 + r() * 1080;
    const d = density(cx, cy);
    if (r() > d * 1.1) continue;
    placed++;
    if (placed % 30 === 0) yield;
    const R = 10 + r() * 16;
    const led = r() < 0.3;
    const col = led ? 1 : 0;
    const base = r() * Math.PI * 2;
    const rings = 2 + Math.floor(r() * 3);
    for (let k = 0; k < rings; k++) {
      const rr = R * (0.3 + (0.7 * (k + 1)) / rings);
      const span = 1.4 + r() * 3.6;
      const start = base + (r() - 0.5) * 1.2;
      const step = 2.5 / rr;
      for (let a = start; a < start + span; a += step) {
        const wob = 1 + Math.sin(a * 3 + k) * 0.08;
        push(cx + Math.cos(a) * rr * wob, cy + Math.sin(a) * rr * wob * 0.86, 0.5 + r() * 0.4, col, 0.45 + r() * 0.35);
      }
    }
    // Cul-de-sacs off the outer ring.
    const sacs = Math.floor(r() * 4);
    for (let k = 0; k < sacs; k++) {
      const a = base + r() * Math.PI * 2;
      const len = 4 + r() * 6;
      const ex = cx + Math.cos(a) * (R + len);
      const ey = cy + Math.sin(a) * (R + len) * 0.86;
      for (let t = 0; t < len; t += 3) push(cx + Math.cos(a) * (R + t), cy + Math.sin(a) * (R + t) * 0.86, 0.5, col, 0.5);
      for (let q = 0; q < 6; q++) push(ex + Math.cos((q / 6) * Math.PI * 2) * 2.4, ey + Math.sin((q / 6) * Math.PI * 2) * 2.4, 0.55, col, 0.55);
    }
  }

  // 3. Highway lights and bright parking lots near the busy stretches.
  for (const h of HIGHWAYS) {
    yield;
    for (let i = 0; i < h.pts.length - 1; i++) {
      const [ax, ay] = h.pts[i];
      const [bx, by] = h.pts[i + 1];
      const len = Math.hypot(bx - ax, by - ay);
      const nx = -(by - ay) / len;
      const ny = (bx - ax) / len;
      for (let t = 0; t < len; t += 6) {
        const x = ax + ((bx - ax) * t) / len;
        const y = ay + ((by - ay) * t) / len;
        const d = density(x, y);
        push(x + nx * 3, y + ny * 3, 1.05, 3, 0.55 + Math.min(0.35, d));
        push(x - nx * 3, y - ny * 3, 1.05, 3, 0.55 + Math.min(0.35, d));
        if (d > 0.45 && r() < 0.035) {
          // A shopping-centre lot: a tight, cool-white grid.
          const side = r() < 0.5 ? 1 : -1;
          const ox = x + nx * side * (12 + r() * 8);
          const oy = y + ny * side * (12 + r() * 8);
          const dx = (bx - ax) / len;
          const dy = (by - ay) / len;
          const cols = 4 + Math.floor(r() * 4);
          const rows = 3 + Math.floor(r() * 2);
          for (let a = 0; a < cols; a++)
            for (let b = 0; b < rows; b++)
              push(ox + dx * a * 2.6 + nx * side * b * 2.6, oy + dy * a * 2.6 + ny * side * b * 2.6, 1.1, 2, 0.85);
        }
      }
    }
  }

  // 4. Lake rings: houses facing the water.
  for (const l of LAKES) {
    const n = Math.round(l.r * 3.2);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      push(l.at[0] + Math.cos(a) * (l.r + 2.2), l.at[1] + Math.sin(a) * (l.r + 2.2), 0.6, 1, 0.7);
    }
  }

  yield;
  // 5. Farms and ranch roads where the county is still open.
  for (let i = 0; i < 700; i++) {
    const x = -60 + r() * 1120;
    const y = -60 + r() * 1120;
    if (density(x, y) < 0.2) push(x, y, 0.45 + r() * 0.5, r() < 0.7 ? 0 : 1, 0.18 + r() * 0.3);
  }

  yield;
  const data = new Float32Array(buf);
  const count = data.length / STRIDE;
  // Sort by reveal order so the map can draw in chunks, core first.
  const idx = Array.from({ length: count }, (_, i) => i).sort((a, b) => data[a * STRIDE + 5] - data[b * STRIDE + 5]);
  yield;
  const sorted = new Float32Array(data.length);
  idx.forEach((from, to) => sorted.set(data.subarray(from * STRIDE, from * STRIDE + STRIDE), to * STRIDE));
  return { data: sorted, count };
}

/** Polyline helpers for moving things along highways in screen space. */
export function measure(pts: readonly Pt[]) {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return cum;
}

export function pointAt(pts: readonly Pt[], cum: number[], dist: number): [number, number, number, number] {
  const total = cum[cum.length - 1];
  let d = ((dist % total) + total) % total;
  let lo = 0;
  let hi = cum.length - 1;
  while (lo < hi - 1) {
    const mid = (lo + hi) >> 1;
    if (cum[mid] <= d) lo = mid;
    else hi = mid;
  }
  const seg = cum[hi] - cum[lo] || 1;
  const t = (d - cum[lo]) / seg;
  const [ax, ay] = pts[lo];
  const [bx, by] = pts[hi];
  d = Math.hypot(bx - ax, by - ay) || 1;
  return [ax + (bx - ax) * t, ay + (by - ay) * t, (bx - ax) / d, (by - ay) / d];
}

/** Runs a generator in slices of about `budget` ms, yielding to the browser between them. */
export function runSliced<T>(gen: Generator<void, T, void>, budget: number, done: (v: T) => void) {
  let cancelled = false;
  const tick = () => {
    if (cancelled) return;
    const end = performance.now() + budget;
    for (;;) {
      const r = gen.next();
      if (r.done) return done(r.value);
      if (performance.now() > end) break;
    }
    setTimeout(tick, 0);
  };
  tick();
  return () => {
    cancelled = true;
  };
}
