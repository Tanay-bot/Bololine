import Link from "next/link";
import type { ComponentPropsWithoutRef, ReactNode } from "react";

const VARIANTS = {
  /** The main action on a screen. Teal glow. One per view. */
  primary:
    "bg-[linear-gradient(100deg,#5eead4,#a7f6e8_55%,#ffe1a8)] text-night-950 shadow-glow-teal hover:brightness-110 active:brightness-95",
  /** Secondary action: glass outline. */
  secondary: "border border-white/15 bg-white/[0.05] text-moon backdrop-blur hover:bg-white/[0.1] hover:border-white/25",
  /** Warm emphasis (e.g. "Claim a founding spot"). */
  amber: "bg-glow-amber text-night-950 shadow-glow-amber hover:brightness-110",
  /** Text link with an amber underline. */
  ghost:
    "text-moon underline decoration-glow-amber/65 decoration-2 underline-offset-[6px] hover:decoration-glow-amber px-1",
} as const;

const SIZES = {
  sm: "min-h-9 px-4 text-sm",
  md: "min-h-11 px-5 text-[15px]",
  lg: "min-h-14 px-7 text-lg",
} as const;

type Common = { variant?: keyof typeof VARIANTS; size?: keyof typeof SIZES; className?: string; children: ReactNode };

/**
 * Button or link. Internal hrefs ("/pricing") render a Next <Link>, other
 * hrefs an <a>, no href a <button>. For the demo phone number use
 * <CallButton>, not this.
 */
export function Button(props: Common & ({ href: string } & Omit<ComponentPropsWithoutRef<"a">, "href">)): ReactNode;
export function Button(props: Common & ({ href?: undefined } & ComponentPropsWithoutRef<"button">)): ReactNode;
export function Button({ variant = "primary", size = "md", className = "", children, ...rest }: Common & Record<string, unknown>) {
  const cls = `inline-flex items-center justify-center gap-2 rounded-chip font-bold tracking-[-0.01em] transition-[filter,background-color,border-color,text-decoration-color] duration-200 ${
    variant === "ghost" ? "min-h-11 text-[15px]" : SIZES[size]
  } ${VARIANTS[variant]} ${className}`;
  const href = rest.href as string | undefined;
  if (href !== undefined) {
    const { href: _h, ...a } = rest as ComponentPropsWithoutRef<"a">;
    void _h;
    return href.startsWith("/") ? (
      <Link href={href} className={cls} {...a}>
        {children}
      </Link>
    ) : (
      <a href={href} className={cls} {...a}>
        {children}
      </a>
    );
  }
  return (
    <button type="button" className={cls} {...(rest as ComponentPropsWithoutRef<"button">)}>
      {children}
    </button>
  );
}
