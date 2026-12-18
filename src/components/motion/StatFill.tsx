import type { CSSProperties, ReactNode } from "react";
import { StatFillDriver } from "./StatFillDriver";
import s from "./StatFill.module.css";

export type StatFillProps = {
  /** e.g. 78 or 41.3 */
  value: number;
  decimals?: number;
  /** y: the glow rises from the bottom to value% of the screen height. x: floods in from the left to value% of the width. */
  axis: "y" | "x";
  /** Heading text (an h2), short: "Why every ring matters". */
  title: string;
  /** The sentence after the number. */
  text: string;
  source: string;
  /** Fill colour: "missed" (red glow) or "languages" (the five non-English language colours). */
  tone?: "missed" | "languages" | "teal";
  /** A rubber stamp that lands when the fill completes, e.g. "Missed call". */
  stamp?: string;
  /** Anything extra inside the pinned screen (absolutely positioned by you). */
  extra?: ReactNode;
  id?: string;
};

// The full-screen stat (from Wave 1 concept C, dark). The section pins for a
// couple of screens of scroll while a fill grows to exactly value% of the
// viewport. Two identical layers are stacked and the coloured one is clipped,
// so the number changes colour exactly where the fill edge crosses it.
//
// Without JS, and with reduced motion, it is one screen tall, finished.
export function StatFill({ value, decimals = 0, axis, title, text, source, tone = "missed", stamp, extra, id }: StatFillProps) {
  const shown = value.toFixed(decimals);
  const words = text.split(" ");
  const hid = id ?? `stat-${shown.replace(".", "-")}`;
  const layer = (flood: boolean) => (
    <div className={`${s.layer} ${flood ? s.flood : s.base}`} aria-hidden={flood || undefined}>
      <div className={s.head}>
        {flood ? (
          <p className={s.title}>{title}</p>
        ) : (
          <h2 id={hid} className={s.title}>
            {title}
          </h2>
        )}
        <p className={s.source}>Source: {source}</p>
      </div>
      <p className={s.num} aria-hidden="true">
        <span data-count="">{shown}</span>
        <span className={s.pct}>%</span>
      </p>
      <p className={s.text}>
        {!flood && <span className="sr-only">{shown}% </span>}
        {words.map((w, i) => (
          <span key={i} className={s.word} style={{ "--i": i } as CSSProperties}>
            {w}{" "}
          </span>
        ))}
      </p>
    </div>
  );

  return (
    <section
      className={`${s.pin} ${axis === "y" ? s.y : s.x}`}
      data-statfill=""
      data-tone={tone}
      data-value={value}
      data-decimals={decimals}
      style={{ "--v": value / 100, "--n": words.length } as CSSProperties}
      aria-labelledby={hid}
    >
      <div className={s.stick}>
        {layer(false)}
        {layer(true)}
        <div className={s.edge} aria-hidden="true">
          <span>
            <span data-count="">{shown}</span>%
          </span>
        </div>
        {stamp && (
          <p className={s.stamp} aria-hidden="true">
            {stamp}
          </p>
        )}
        {extra}
      </div>
      <StatFillDriver />
    </section>
  );
}
