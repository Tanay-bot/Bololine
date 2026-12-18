import type { ReactNode } from "react";
import type { LanguageCode } from "@/lib/options";

const TONES = {
  teal: "border-glow-teal/35 bg-glow-teal/10 text-glow-teal-soft [--dot:var(--color-glow-teal)]",
  amber: "border-glow-amber/35 bg-glow-amber/10 text-glow-amber-soft [--dot:var(--color-glow-amber)]",
  red: "border-glow-red/45 bg-glow-red/10 text-glow-red-soft [--dot:var(--color-glow-red)]",
  neutral: "border-white/12 bg-white/[0.04] text-mist [--dot:var(--color-mist)]",
  lang: "border-[color-mix(in_oklab,var(--lang)_45%,transparent)] bg-[color-mix(in_oklab,var(--lang)_10%,transparent)] text-[var(--lang)] [--dot:var(--lang)]",
} as const;

/**
 * Small status pill: "● Live", "Founding rate", "Illustration". Mono caps.
 * tone="lang" + lang="hi" tints it in that language's colour.
 */
export function Badge({
  children,
  tone = "neutral",
  lang,
  dot = true,
  className = "",
}: {
  children: ReactNode;
  tone?: keyof typeof TONES;
  lang?: LanguageCode;
  dot?: boolean;
  className?: string;
}) {
  return (
    <span
      data-lang={lang}
      className={`inline-flex items-center gap-1.5 rounded-chip border px-2.5 py-1 font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] ${TONES[tone]} ${className}`}
    >
      {dot && <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[var(--dot)] shadow-[0_0_8px_var(--dot)]" />}
      {children}
    </span>
  );
}
