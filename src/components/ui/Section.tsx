import type { ReactNode } from "react";
import type { LanguageCode } from "@/lib/options";

const TONES = {
  /** Plain night. Most sections. */
  night: "",
  /** A slightly lifted band, to separate neighbours without a line. */
  deep: "bg-night-900 border-y border-white/[0.05]",
  /** Night with a soft coloured glow from below (teal, or `lang`). */
  glow: "",
} as const;

/**
 * A page section: vertical rhythm (py-section), centred container
 * (max-w-site, px-gutter). `bleed` drops the container for full-width art.
 * Give it `labelledBy` pointing at its heading's id.
 */
export function Section({
  id,
  tone = "night",
  lang,
  bleed = false,
  tight = false,
  labelledBy,
  className = "",
  containerClassName = "",
  children,
}: {
  id?: string;
  tone?: keyof typeof TONES;
  /** With tone="glow": glow in this language's colour. */
  lang?: LanguageCode;
  bleed?: boolean;
  /** Half the vertical padding. */
  tight?: boolean;
  labelledBy?: string;
  className?: string;
  containerClassName?: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      data-lang={lang}
      aria-labelledby={labelledBy}
      className={`relative isolate scroll-mt-[var(--header-h)] ${tight ? "py-[calc(var(--spacing-section)/2)]" : "py-section"} ${TONES[tone]} ${className}`}
    >
      {tone === "glow" && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(70%_55%_at_50%_100%,color-mix(in_oklab,var(--lang,var(--color-glow-teal))_16%,transparent),transparent_70%)]"
        />
      )}
      {bleed ? children : <div className={`mx-auto w-full max-w-site px-gutter ${containerClassName}`}>{children}</div>}
    </section>
  );
}
