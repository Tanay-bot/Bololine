import { LANGUAGES, type LanguageCode } from "@/lib/options";
import s from "./ui.module.css";

/**
 * Six language lines; the live one lights up in its colour.
 * `active` = the lit line (null = all dark). `phase` tints the dark rims
 * (amber while ringing, red when missed). size="lg" adds English names and
 * channel numbers, for use as a section centrepiece.
 */
export function Switchboard({
  active = null,
  phase,
  size = "sm",
  className = "",
  label = "Languages BoloLine answers in",
}: {
  active?: LanguageCode | null;
  phase?: "ring" | "missed" | "live" | "ended";
  size?: "sm" | "lg";
  className?: string;
  /** Accessible name for the list. */
  label?: string;
}) {
  return (
    <ul className={`${s.board} ${size === "lg" ? s.boardLg : ""} ${className}`} data-phase={phase} aria-label={label}>
      {LANGUAGES.map((l, i) => (
        <li key={l.code} data-lang={l.code} data-on={l.code === active || undefined} className={s.jack}>
          <i aria-hidden="true" />
          {size === "lg" && (
            <span className={s.jackCh} aria-hidden="true">
              L{i + 1}
            </span>
          )}
          <span lang={l.code} dir={l.dir} className={s.jackName}>
            {l.nativeName}
          </span>
          {size === "lg" && l.code !== "en" && <span className={s.jackEn}>{l.name}</span>}
        </li>
      ))}
    </ul>
  );
}
