import type { CSSProperties, ReactNode } from "react";

type Props = {
  id: string;
  index: string;
  label: string;
  value: number;
  decimals: number;
  text: string;
  source: string;
  /** y: colour floods up from the bottom. x: colour floods in from the left. */
  axis: "y" | "x";
  /** Optional extra layer, e.g. the "missed call" stamp. */
  extra?: ReactNode;
};

// A pinned, full-screen stat. The colour flood fills exactly value% of the
// screen while the number counts up and the sentence lights up word by word.
// Two identical layers (plain and flooded) are stacked; the flooded one is
// clipped, so the type changes colour exactly where the flood line crosses it.
export function StatPin({ id, index, label, value, decimals, text, source, axis, extra }: Props) {
  const words = text.split(" ");
  const shown = value.toFixed(decimals);
  const style = {
    "--v": value / 100,
    "--n": words.length,
  } as CSSProperties;

  const layer = (flood: boolean) => (
    <div className={`kc-layer ${flood ? "kc-layer--flood" : "kc-layer--base"}`} aria-hidden={flood || undefined}>
      <div className="kc-stat-head">
        {flood ? (
          <p className="kc-label">
            <span>{index}</span>
            {label}
          </p>
        ) : (
          <h2 id={id} className="kc-label">
            <span>{index}</span>
            {label}
          </h2>
        )}
        <p className="kc-stat-src">Source: {source}</p>
      </div>
      <p className="kc-stat-num" aria-hidden="true">
        <span data-kc-count={value} data-dec={decimals}>
          {shown}
        </span>
        <span className="kc-stat-pct">%</span>
      </p>
      <p className="kc-stat-text">
        {!flood && <span className="kc-sr">{shown}% </span>}
        {words.map((w, i) => (
          <span key={i} className="kc-w" style={{ "--i": i } as CSSProperties}>
            {w}{" "}
          </span>
        ))}
      </p>
    </div>
  );

  return (
    <section
      className={`kc-pin kc-pin--${axis}`}
      data-kc-pin=""
      data-from="0.06"
      data-to="0.55"
      style={style}
      aria-labelledby={id}
    >
      <div className="kc-stick">
        {layer(false)}
        {layer(true)}
        <div className="kc-flood-line" aria-hidden="true">
          <span>
            <span data-kc-count={value} data-dec={decimals}>
              {shown}
            </span>
            %
          </span>
        </div>
        {extra}
      </div>
    </section>
  );
}
