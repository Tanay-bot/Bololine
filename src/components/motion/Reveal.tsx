import type { CSSProperties, ElementType, ReactNode } from "react";

/**
 * Fades and lifts its content in as it scrolls into view. Pure CSS
 * (scroll-driven animations): zero JavaScript, nothing hidden without
 * support, nothing moves with reduced motion. See `.reveal` in globals.css.
 *
 *   <Reveal>…</Reveal>                 lift + fade
 *   <Reveal variant="left">…</Reveal>  slide in from the left
 *   <Reveal variant="scale">…</Reveal> grow in
 *   <Reveal delay={2}>…</Reveal>       starts a little lower (stagger siblings 0–3)
 */
export function Reveal({
  as: Tag = "div",
  variant = "up",
  delay = 0,
  className,
  children,
  ...rest
}: {
  as?: ElementType;
  variant?: "up" | "left" | "scale";
  delay?: 0 | 1 | 2 | 3;
  className?: string;
  children: ReactNode;
} & Record<string, unknown>) {
  return (
    <Tag
      className={`reveal ${className ?? ""}`}
      data-reveal={variant === "up" ? undefined : variant}
      style={delay ? ({ "--reveal-delay": delay } as CSSProperties) : undefined}
      {...rest}
    >
      {children}
    </Tag>
  );
}
