import type { ElementType, ReactNode } from "react";
import type { LanguageCode } from "@/lib/options";

const TONES = {
  /** Frosted glass over the night: default. */
  glass: "glass",
  /** Opaque raised surface, for dense content. */
  solid: "bg-night-800 border border-white/[0.07]",
  /** Hairline only, for quiet groupings. */
  outline: "border border-white/10 bg-transparent",
} as const;

/**
 * A rounded surface. `lang` tints the edge and adds a top glow line in that
 * language's colour; `glow` adds a soft halo (teal by default, or the lang).
 */
export function Card({
  as: Tag = "div",
  tone = "glass",
  lang,
  glow = false,
  interactive = false,
  className = "",
  children,
}: {
  as?: ElementType;
  tone?: keyof typeof TONES;
  lang?: LanguageCode;
  glow?: boolean;
  /** Lift and brighten on hover (for cards that are links). */
  interactive?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Tag
      data-lang={lang}
      className={`relative overflow-hidden rounded-card p-6 sm:p-7 ${TONES[tone]} ${
        lang ? "border-[color-mix(in_oklab,var(--lang)_35%,transparent)]" : ""
      } ${glow ? (lang ? "shadow-[0_0_60px_-14px_var(--lang)]" : "shadow-glow-teal") : "shadow-card"} ${
        interactive ? "transition duration-300 hover:-translate-y-1 hover:border-white/20 hover:bg-night-700/60" : ""
      } ${className}`}
    >
      {lang && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-6 top-0 h-px bg-[linear-gradient(90deg,transparent,var(--lang),transparent)]"
        />
      )}
      {children}
    </Tag>
  );
}
