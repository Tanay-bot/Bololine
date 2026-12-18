import type { ReactNode } from "react";
import type { LanguageCode } from "@/lib/options";
import s from "./ui.module.css";

/**
 * One line of a call. Agent bubbles sit left and glow in `voice` (the
 * language BoloLine is speaking); caller bubbles sit right, warm. Give `lang`
 * when the text is in another script; add `translation` for the English.
 */
export function TranscriptBubble({
  who,
  children,
  lang,
  translation,
  label,
  voice,
  className = "",
}: {
  who: "agent" | "caller";
  children: ReactNode;
  /** Language of the text itself (sets lang/dir for correct shaping). */
  lang?: LanguageCode;
  translation?: string;
  /** Overrides "BoloLine" / "Caller". */
  label?: ReactNode;
  /** Agent bubbles: the language BoloLine is speaking (tints the bubble). Default brand teal. */
  voice?: LanguageCode;
  className?: string;
}) {
  const tint = who === "agent" ? voice : undefined;
  return (
    <div className={`${s.bubble} ${who === "agent" ? s.bubbleAgent : s.bubbleCaller} ${className}`} data-lang={tint} data-tinted={tint ? "" : undefined}>
      <span className={s.who} data-lang={who === "caller" ? lang : undefined}>{label ?? (who === "agent" ? "BoloLine" : "Caller")}</span>
      <p lang={lang} dir={lang === "ur" ? "rtl" : undefined} className={lang && lang !== "en" ? s.orig : undefined}>
        {children}
      </p>
      {translation && <p className={s.trans}>“{translation}”</p>}
    </div>
  );
}
