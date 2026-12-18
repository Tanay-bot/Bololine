import type { LanguageCode } from "@/lib/options";
import { langOf } from "./languages";
import s from "./ui.module.css";

/**
 * A language, in its own script and colour.
 *   variant="dot"      ● हिन्दी            (lists, legends)
 *   variant="solid"    filled pill         (tags, filters)
 *   variant="detected" ● Language detected हिन्दी switching to Hindi   (the call moment)
 * `english` adds the English name after the native one.
 */
export function LanguageChip({
  code,
  variant = "dot",
  english = false,
  className = "",
}: {
  code: LanguageCode;
  variant?: "dot" | "solid" | "detected";
  english?: boolean;
  className?: string;
}) {
  const l = langOf(code);
  if (variant === "detected") {
    return (
      <span data-lang={code} className={`${s.detect} ${className}`}>
        <i className={s.detectDot} aria-hidden="true" />
        Language detected
        <span lang={code} dir={l.dir} className={s.detectLang}>
          {l.nativeName}
        </span>
        {code !== "en" && <span className={s.detectSub}>switching to {l.name}</span>}
      </span>
    );
  }
  return (
    <span data-lang={code} className={`${s.chip} ${variant === "solid" ? s.chipSolid : ""} ${className}`}>
      <i aria-hidden="true" />
      <span lang={code} dir={l.dir}>
        {l.nativeName}
      </span>
      {english && code !== "en" && <span className={s.chipEn}>{l.name}</span>}
    </span>
  );
}
