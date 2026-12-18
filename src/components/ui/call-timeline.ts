// A pure timeline: given the calls and a time in ms, say exactly what the hero
// shows. Pure so it can pause, loop, and jump to a still frame for
// reduced motion without any timers to untangle.
import type { DemoCall } from "./call-script";

export type Phase = "ring" | "missed" | "live" | "ended";

export type Frame = {
  call: number;
  /** How many times the whole loop has played (so a repeated call gets a new key). */
  cycle: number;
  phase: Phase;
  /** 1..3 rings of the owner's phone heard so far. */
  rings: number;
  /** Beats fully shown. The beat at this index is the one being spoken. */
  beat: number;
  /** Tokens of the current beat shown so far. */
  tokens: number;
  speaker: "agent" | "caller";
  speaking: boolean;
  detected: boolean;
  notify: boolean;
  outro: boolean;
  /** Call timer, whole seconds since BoloLine picked up. */
  seconds: number;
};

type BeatPlan = { start: number; rate: number; count: number; end: number; detectAt?: number };
type CallPlan = { answer: number; beats: BeatPlan[]; ended: number; notify: number; outro: number; total: number };

const RING = 720;
const MISSED_AT = RING * 3;
const ANSWER_AT = MISSED_AT + 650;

let segmenter: Intl.Segmenter | null | undefined;
function graphemes(s: string): string[] {
  if (segmenter === undefined) {
    segmenter = typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null;
  }
  return segmenter ? Array.from(segmenter.segment(s), (x) => x.segment) : Array.from(s);
}

/** Split a line into the chunks that appear one at a time, like live captions. */
export function tokenize(text: string, lang?: string): string[] {
  if (lang === "zh") {
    const g = graphemes(text);
    const out: string[] = [];
    for (let i = 0; i < g.length; i += 2) out.push(g.slice(i, i + 2).join(""));
    return out;
  }
  return text.match(/\S+\s*/g) ?? [text];
}

function planCall(call: DemoCall): CallPlan {
  let cursor = ANSWER_AT + 350;
  let detected = false;
  const beats: BeatPlan[] = call.beats.map((b) => {
    const count = tokenize(b.text, b.lang).length;
    const rate = b.who === "agent" ? 92 : b.lang === "zh" ? 190 : 150;
    const start = cursor + 260;
    const end = start + count * rate;
    let detectAt: number | undefined;
    cursor = end + 520;
    if (b.lang && !detected) {
      detected = true;
      detectAt = end + 220;
      cursor += 1100;
    }
    return { start, rate, count, end, detectAt };
  });
  const ended = cursor + 150;
  const notify = ended + 550;
  const outro = notify + 4300;
  return { answer: ANSWER_AT, beats, ended, notify, outro, total: outro + 650 };
}

export function planAll(calls: DemoCall[]) {
  const plans = calls.map(planCall);
  const total = plans.reduce((s, p) => s + p.total, 0);
  return { plans, total };
}

export function frameAt(calls: DemoCall[], plan: ReturnType<typeof planAll>, tGlobal: number): Frame {
  const cycle = Math.floor(tGlobal / plan.total);
  let t = tGlobal % plan.total;
  let call = 0;
  while (t >= plan.plans[call].total) {
    t -= plan.plans[call].total;
    call++;
  }
  const p = plan.plans[call];
  const c = calls[call];
  const base: Frame = {
    call,
    cycle,
    phase: "ring",
    rings: Math.min(3, Math.floor(t / RING) + 1),
    beat: 0,
    tokens: 0,
    speaker: "agent",
    speaking: false,
    detected: false,
    notify: false,
    outro: false,
    seconds: 0,
  };
  if (t < MISSED_AT) return base;
  if (t < p.answer) return { ...base, phase: "missed", rings: 3 };

  const f: Frame = { ...base, phase: "live", rings: 3, seconds: Math.floor((t - p.answer) / 1000) };
  for (let i = 0; i < p.beats.length; i++) {
    const b = p.beats[i];
    if (b.detectAt !== undefined && t >= b.detectAt) f.detected = true;
    if (t < b.start) {
      f.beat = i;
      f.tokens = 0;
      f.speaker = c.beats[i].who;
      return f;
    }
    if (t < b.end) {
      f.beat = i;
      f.tokens = Math.min(b.count, Math.floor((t - b.start) / b.rate) + 1);
      f.speaker = c.beats[i].who;
      f.speaking = true;
      return f;
    }
  }
  f.beat = p.beats.length;
  f.speaker = c.beats[c.beats.length - 1].who;
  if (t >= p.ended) {
    f.phase = "ended";
    f.seconds = Math.floor((p.ended - p.answer) / 1000);
  }
  if (t >= p.notify) f.notify = true;
  if (t >= p.outro) f.outro = true;
  return f;
}

/** The still frame for reduced motion: the first call, finished, owner texted. */
export function finalFrame(calls: DemoCall[], plan: ReturnType<typeof planAll>): Frame {
  const p = plan.plans[0];
  return { ...frameAt(calls, plan, p.notify + 10), outro: false };
}

export function frameKey(f: Frame) {
  return `${f.cycle}|${f.call}|${f.phase}|${f.rings}|${f.beat}|${f.tokens}|${f.detected}|${f.notify}|${f.outro}|${f.seconds}|${f.speaking}`;
}
