import type { ReactNode } from "react";
import type { LanguageCode } from "@/lib/options";

/**
 * Eyebrow + display heading + lede, the standard section opener.
 * Put <em> in the title for the serif-italic accent:
 *   <SectionHeading eyebrow="Six lines, always open" title={<>BoloLine <em>speaks</em> six languages.</>} />
 */
export function SectionHeading({
  id,
  eyebrow,
  title,
  lede,
  as: Tag = "h2",
  size = "lg",
  align = "left",
  dot,
  className = "",
}: {
  id?: string;
  eyebrow?: ReactNode;
  title: ReactNode;
  lede?: ReactNode;
  as?: "h1" | "h2" | "h3";
  /** xl for page titles (h1), lg for sections, md for sub-sections. */
  size?: "xl" | "lg" | "md";
  align?: "left" | "center";
  /** Eyebrow dot colour: a language, or "red"/"amber". Default teal. */
  dot?: LanguageCode | "red" | "amber";
  className?: string;
}) {
  const sizes = { xl: "text-display-xl", lg: "text-display-lg", md: "text-display-md" };
  const dotStyle =
    dot === "red"
      ? "[--dot:var(--color-glow-red)]"
      : dot === "amber"
        ? "[--dot:var(--color-glow-amber)]"
        : dot
          ? "[--dot:var(--lang)]"
          : "";
  return (
    <div className={`${align === "center" ? "mx-auto text-center" : ""} max-w-3xl ${className}`}>
      {eyebrow && (
        <p className={`eyebrow ${dotStyle}`} data-lang={dot && dot !== "red" && dot !== "amber" ? dot : undefined}>
          <span className="eyebrow-dot" aria-hidden="true" />
          {eyebrow}
        </p>
      )}
      <Tag id={id} className={`display ${sizes[size]} mt-5 text-balance text-moon`}>
        {title}
      </Tag>
      {lede && (
        <p className={`mt-5 text-lede text-mist ${align === "center" ? "mx-auto" : ""} max-w-prose text-pretty`}>{lede}</p>
      )}
    </div>
  );
}
