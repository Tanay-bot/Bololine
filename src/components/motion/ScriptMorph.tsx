"use client";

import { useEffect, useRef } from "react";
import type { LanguageCode } from "@/lib/options";
import s from "./motion.module.css";

export type MorphPhrase = { lang: LanguageCode; text: string; dir: "ltr" | "rtl" };

/** "in any language" in the six languages. Non-English lines need a native-speaker check. */
export const ANY_LANGUAGE: MorphPhrase[] = [
  { lang: "en", text: "in any language", dir: "ltr" },
  { lang: "hi", text: "किसी भी भाषा में", dir: "ltr" },
  { lang: "ur", text: "کسی بھی زبان میں", dir: "rtl" },
  { lang: "es", text: "en cualquier idioma", dir: "ltr" },
  { lang: "vi", text: "bằng bất kỳ ngôn ngữ nào", dir: "ltr" },
  { lang: "zh", text: "用任何语言", dir: "ltr" },
];

// Scramble glyphs, grouped by script so a phrase scrambles mostly in the
// script it is about to become (and stays about the same width).
const POOLS: Record<LanguageCode, string[]> = {
  en: Array.from("ABCDEFGHJKLMNPRSTUVWXYZabcdeghknorsuvwxyz"),
  hi: Array.from("कखगघचजटडतदनपबमयरलवसह"),
  ur: Array.from("ابپتجچحخدرزسشصعفقکگلمنوہی"),
  es: Array.from("abcdeghilmnorstuñéóúáí"),
  vi: Array.from("ăâđêôơưạấầắẫặbcdghmnt"),
  zh: Array.from("的一是不人我在有这中大来说们语言"),
};
const ALL = Object.values(POOLS).flat();

let seg: Intl.Segmenter | null | undefined;
function graphemes(text: string) {
  if (seg === undefined) seg = "Segmenter" in Intl ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null;
  return seg ? Array.from(seg.segment(text), (x) => x.segment) : Array.from(text);
}

/**
 * A phrase that scrambles through six scripts and resolves into the next
 * language, tinted in that language's colour. Screen readers get `label`
 * (stable text); the moving part is aria-hidden. With reduced motion it shows
 * the first phrase, still.
 */
export function ScriptMorph({
  phrases = ANY_LANGUAGE,
  label,
  className,
  hold = 2200,
  firstHold = 3600,
}: {
  phrases?: MorphPhrase[];
  /** What screen readers hear. Defaults to the first phrase. */
  label?: string;
  className?: string;
  /** ms each phrase rests before morphing. */
  hold?: number;
  firstHold?: number;
}) {
  const box = useRef<HTMLSpanElement>(null);
  const text = useRef<HTMLSpanElement>(null);
  const measure = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = text.current!;
    const outer = box.current!;
    const m = measure.current!;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      // Still: just keep the first phrase fitted to its box.
      const fitFirst = () => {
        m.textContent = phrases[0].text;
        m.lang = phrases[0].lang;
        el.style.setProperty("--fit", String(Math.min(1, (outer.clientWidth - 6) / Math.max(1, m.getBoundingClientRect().width))));
      };
      fitFirst();
      // Only re-fit when the available width really changes: --fit can change
      // the box's own size, and re-fitting on that would loop forever.
      let lastW = outer.clientWidth;
      const ro = new ResizeObserver(() => {
        if (Math.abs(outer.clientWidth - lastW) < 1) return;
        lastW = outer.clientWidth;
        fitFirst();
      });
      ro.observe(outer);
      return () => ro.disconnect();
    }
    let idx = 0;
    let fits: number[] = [];
    const computeFits = () => {
      const avail = outer.clientWidth;
      fits = phrases.map((p) => {
        m.textContent = p.text;
        m.lang = p.lang;
        return Math.min(1, (avail - 6) / Math.max(1, m.getBoundingClientRect().width));
      });
    };
    computeFits();
    el.style.setProperty("--fit", String(fits[0]));
    // Only re-fit when the available width really changes (see above).
    let lastW = outer.clientWidth;
    const ro = new ResizeObserver(() => {
      if (Math.abs(outer.clientWidth - lastW) < 1) return;
      lastW = outer.clientWidth;
      computeFits();
      el.style.setProperty("--fit", String(fits[idx]));
    });
    ro.observe(outer);

    let visible = true;
    let timer = 0;
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
    });
    io.observe(outer);

    const morphTo = (next: number) => {
      const from = graphemes(phrases[idx].text);
      const to = graphemes(phrases[next].text);
      const p = phrases[next];
      const pool = [...POOLS[p.lang], ...POOLS[p.lang], ...ALL];
      el.lang = p.lang;
      el.dir = p.dir;
      el.dataset.lang = p.lang;
      // While scrambling, size for the wider of the two phrases.
      el.style.setProperty("--fit", String(Math.min(fits[idx], fits[next]) * 0.94));
      el.dataset.scrambling = "";
      const start = performance.now();
      const dur = 950;
      let lastStep = -1;
      const tick = (now: number) => {
        const q = Math.min(1, (now - start) / dur);
        const step = Math.floor((now - start) / 45);
        if (step !== lastStep || q === 1) {
          lastStep = step;
          const len = Math.round(from.length + (to.length - from.length) * Math.min(1, q * 1.6));
          const resolved = Math.floor((Math.max(0, q - 0.25) / 0.75) * to.length);
          let out = "";
          for (let i = 0; i < len; i++) {
            if (i < resolved) out += to[i];
            else if (to[i] === " " || from[i] === " ") out += " ";
            else out += pool[(Math.random() * pool.length) | 0];
          }
          el.textContent = q === 1 ? p.text : out;
        }
        if (q < 1) raf = requestAnimationFrame(tick);
        else {
          delete el.dataset.scrambling;
          el.style.setProperty("--fit", String(fits[next]));
          idx = next;
          schedule();
        }
      };
      raf = requestAnimationFrame(tick);
    };

    const schedule = () => {
      timer = window.setTimeout(
        function wait() {
          if (!visible || document.hidden) {
            timer = window.setTimeout(wait, 400);
            return;
          }
          morphTo((idx + 1) % phrases.length);
        },
        idx === 0 ? firstHold : hold,
      );
    };
    schedule();

    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, [phrases, hold, firstHold]);

  const first = phrases[0];
  return (
    <span className={`${s.morph} ${className ?? ""}`}>
      <span className="sr-only">{label ?? first.text}</span>
      <span ref={box} className={s.morphBox} aria-hidden="true">
        <span ref={text} lang={first.lang} dir={first.dir} data-lang={first.lang} className={s.morphText}>
          {first.text}
        </span>
        <span ref={measure} className={s.morphMeasure} />
      </span>
    </span>
  );
}
