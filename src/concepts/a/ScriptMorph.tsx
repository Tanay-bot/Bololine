"use client";

import { useEffect, useRef } from "react";

type Phrase = { lang: string; text: string; dir: "ltr" | "rtl" };

const POOL = Array.from(
  "कखगघचजटडतदनपबमयरलवसहक्षअआइ" +
    "ابپتجچحخدرزسشصعفقکگلمنوہی" +
    "ABCDEFGHJKLMNPRSTUVWXYZñéóú" +
    "ăâđêôơưạấầắẫặ" +
    "的一是不人我在有这中大来说们语言",
);

let seg: Intl.Segmenter | null | undefined;
function graphemes(s: string) {
  if (seg === undefined) seg = "Segmenter" in Intl ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null;
  return seg ? Array.from(seg.segment(s), (x) => x.segment) : Array.from(s);
}

// Text that scrambles through glyphs of six scripts, then resolves into the
// next phrase. Visual only: the parent supplies the readable text.
export function ScriptMorph({ phrases, className }: { phrases: Phrase[]; className?: string }) {
  const box = useRef<HTMLSpanElement>(null);
  const text = useRef<HTMLSpanElement>(null);
  const measure = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = text.current!;
    const outer = box.current!;
    const m = measure.current!;
    let idx = 0;
    let fits: number[] = [];
    const computeFits = () => {
      const avail = outer.clientWidth;
      fits = phrases.map((p) => {
        m.textContent = p.text;
        m.lang = p.lang;
        return Math.min(1, (avail - 4) / Math.max(1, m.getBoundingClientRect().width));
      });
    };
    computeFits();
    const ro = new ResizeObserver(() => {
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
      el.lang = p.lang;
      el.dir = p.dir;
      el.style.setProperty("--fit", String(fits[next]));
      el.classList.add("is-scrambling");
      const start = performance.now();
      const dur = 900;
      let lastStep = -1;
      const tick = (now: number) => {
        const q = Math.min(1, (now - start) / dur);
        const step = Math.floor((now - start) / 45);
        if (step !== lastStep || q === 1) {
          lastStep = step;
          const len = Math.round(from.length + (to.length - from.length) * Math.min(1, q * 1.6));
          const resolved = Math.floor(Math.max(0, q - 0.25) / 0.75 * to.length);
          let out = "";
          for (let i = 0; i < len; i++) {
            if (i < resolved) out += to[i];
            else if (to[i] === " " || from[i] === " ") out += " ";
            else out += POOL[(Math.random() * POOL.length) | 0];
          }
          el.textContent = q === 1 ? p.text : out;
        }
        if (q < 1) raf = requestAnimationFrame(tick);
        else {
          el.classList.remove("is-scrambling");
          idx = next;
          schedule();
        }
      };
      raf = requestAnimationFrame(tick);
    };

    const schedule = () => {
      const hold = idx === 0 ? 3600 : 2100;
      timer = window.setTimeout(function wait() {
        if (!visible || document.hidden) {
          timer = window.setTimeout(wait, 500);
          return;
        }
        morphTo((idx + 1) % phrases.length);
      }, hold);
    };
    schedule();

    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, [phrases]);

  const first = phrases[0];
  return (
    <span ref={box} className={`ca-morph ${className ?? ""}`} aria-hidden="true">
      <span ref={text} lang={first.lang} dir={first.dir} className="ca-morph-text">
        {first.text}
      </span>
      <span ref={measure} className="ca-morph-measure" />
    </span>
  );
}
