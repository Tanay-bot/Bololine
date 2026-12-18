import type { CSSProperties } from "react";
import { INDUSTRIES } from "@/lib/industries";
import { LANGUAGES, type LanguageCode } from "@/lib/options";
import { MarqueeDriver } from "./MarqueeDriver";
import s from "./Marquee.module.css";

export type MarqueeItem = string | { text: string; lang: LanguageCode; dir?: "ltr" | "rtl" };
export type MarqueeRow = {
  items: MarqueeItem[];
  /** Seconds per loop. Lower is faster. */
  duration?: number;
  reverse?: boolean;
  /** display: big bold caps · serif: italic serif · lang: each item in its language colour · outline: hollow caps */
  style?: "display" | "serif" | "lang" | "outline";
};

/** Rows of the real questions callers ask (from src/lib/industries.ts), plus the six taglines. */
export function questionRows(): MarqueeRow[] {
  const q = (slug: (typeof INDUSTRIES)[number]["slug"]) => INDUSTRIES.find((i) => i.slug === slug)?.questions ?? [];
  return [
    { items: q("restaurants"), duration: 52, style: "display" },
    { items: LANGUAGES.map((l) => ({ text: l.tagline, lang: l.code, dir: l.dir })), duration: 70, reverse: true, style: "lang" },
    { items: q("salons"), duration: 60, style: "serif" },
    { items: q("auto-shops"), duration: 46, reverse: true, style: "outline" },
    { items: q("tutoring"), duration: 56, style: "display" },
  ];
}

const DOTS: LanguageCode[] = ["hi", "ur", "es", "vi", "zh", "en"];

/**
 * Tilted rows of text that scroll sideways forever and lean with your scroll
 * speed. Decorative: pass `srList` (or render your own list) so screen readers
 * get the items once. With reduced motion the rows stand still, staggered.
 * Pure CSS animation; the tiny driver only adds the lean and pauses off screen.
 */
export function Marquee({
  rows,
  tilt = -4,
  srList = true,
  className,
}: {
  rows: MarqueeRow[];
  /** Degrees. 0 for flat rows. */
  tilt?: number;
  /** Render a visually hidden list of every item for screen readers. */
  srList?: boolean;
  className?: string;
}) {
  const render = (row: MarqueeRow) =>
    row.items.map((it, i) => {
      const dot = DOTS[i % DOTS.length];
      return (
        <span key={i} className={s.item}>
          {typeof it === "string" ? (
            it
          ) : (
            <span lang={it.lang} dir={it.dir} data-lang={it.lang} className={s.langText}>
              {it.text}
            </span>
          )}
          <span className={s.sep} data-lang={dot} />
        </span>
      );
    });

  return (
    <div className={`${s.marquee} ${className ?? ""}`} style={{ "--tilt": `${tilt}deg` } as CSSProperties} data-marquee="">
      {srList && (
        <ul className="sr-only">
          {rows.flatMap((r, ri) =>
            r.items.map((it, i) =>
              typeof it === "string" ? (
                <li key={`${ri}-${i}`}>{it}</li>
              ) : (
                <li key={`${ri}-${i}`} lang={it.lang} dir={it.dir}>
                  {it.text}
                </li>
              ),
            ),
          )}
        </ul>
      )}
      <div className={s.tilt} aria-hidden="true">
        {rows.map((row, r) => (
          <div key={r} className={s.row} data-style={row.style ?? "display"}>
            <div className={`${s.track} ${row.reverse ? s.rev : ""}`} style={{ "--dur": `${row.duration ?? 50}s` } as CSSProperties}>
              <div className={s.set}>{render(row)}</div>
              <div className={s.set}>{render(row)}</div>
            </div>
          </div>
        ))}
      </div>
      <MarqueeDriver />
    </div>
  );
}
