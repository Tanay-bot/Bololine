import { LanguageChip } from "@/components/ui/LanguageChip";
import type { LanguageCode } from "@/lib/options";
import s from "./conversion.module.css";

const ROWS: { kind: string; lang: LanguageCode; tone: "teal" | "amber" }[] = [
  { kind: "Pickup order request", lang: "hi", tone: "amber" },
  { kind: "Booking request", lang: "es", tone: "teal" },
  { kind: "Message", lang: "vi", tone: "teal" },
  { kind: "Question answered", lang: "ur", tone: "teal" },
  { kind: "Pickup order request", lang: "zh", tone: "amber" },
];

/** An illustration of the owner dashboard, frosted and locked until it opens. */
export function LockedDashboard() {
  return (
    <figure className={s.dash}>
      <div className={s.dashScreen} aria-hidden="true">
        <div className={s.dashBar}>
          <span className={s.dashDots}>
            <i />
            <i />
            <i />
          </span>
          <span className={s.dashUrl}>bololine · owner dashboard</span>
        </div>
        <div className={s.dashBody}>
          <div className={s.dashTiles}>
            <span />
            <span />
            <span />
          </div>
          <ul className={s.dashRows}>
            {ROWS.map((r, i) => (
              <li key={i} data-tone={r.tone}>
                <i />
                <span className={s.dashKind}>{r.kind}</span>
                <LanguageChip code={r.lang} />
                <b />
              </li>
            ))}
          </ul>
        </div>
        <div className={s.dashFrost} />
      </div>
      <div className={s.dashLock}>
        <span className={s.lockIcon} aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <rect x="5" y="10.5" width="14" height="10" rx="3" />
            <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
          </svg>
        </span>
        <p className={s.lockTitle}>Opens January 2027</p>
        <p className={s.lockSub}>For our first businesses</p>
      </div>
      <figcaption className={s.dashCaption}>Illustration of the owner dashboard</figcaption>
    </figure>
  );
}
