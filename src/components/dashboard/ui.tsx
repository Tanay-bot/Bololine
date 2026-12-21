import type { ReactNode } from "react";

// Shared class strings and small server-safe primitives for the owner
// dashboard and the admin area. Calm night surfaces, large tap targets.

export const inputClass =
  "w-full min-h-11 rounded-xl border border-white/12 bg-night-950/70 px-3 py-2 text-[15px] text-moon placeholder:text-haze transition-colors focus:border-glow-teal/60 disabled:cursor-not-allowed disabled:opacity-60";
export const labelClass = "mb-1.5 block text-sm font-semibold text-mist";
export const hintClass = "mt-1.5 text-sm leading-relaxed text-haze";
export const checkClass = "h-5 w-5 accent-[var(--color-glow-teal)]";

export const btnPrimary =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-chip bg-[linear-gradient(100deg,#5eead4,#a7f6e8_55%,#ffe1a8)] px-5 text-[15px] font-bold text-night-950 shadow-glow-teal transition-[filter] hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:brightness-100";
export const btnSecondary =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-chip border border-white/15 bg-white/[0.05] px-5 text-[15px] font-semibold text-moon transition-colors hover:bg-white/[0.1] disabled:cursor-not-allowed disabled:opacity-60";
export const btnDanger =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-chip border border-glow-red/40 bg-glow-red/10 px-5 text-[15px] font-semibold text-glow-red-soft transition-colors hover:bg-glow-red/20 disabled:cursor-not-allowed disabled:opacity-60";
export const btnQuiet =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-chip px-3 text-sm font-semibold text-mist transition-colors hover:bg-white/[0.06] hover:text-moon disabled:cursor-not-allowed disabled:opacity-50";

export function PageTitle({
  eyebrow,
  title,
  lede,
  children,
}: {
  eyebrow?: string;
  title: string;
  lede?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && (
          <p className="eyebrow">
            <span className="eyebrow-dot" aria-hidden="true" />
            {eyebrow}
          </p>
        )}
        <h1 className="display mt-3 text-[clamp(1.9rem,5vw,2.6rem)] font-extrabold leading-tight tracking-[-0.03em] text-moon">
          {title}
        </h1>
        {lede && <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-mist">{lede}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

export function Panel({
  id,
  title,
  description,
  actions,
  children,
  className = "",
}: {
  id?: string;
  title?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      id={id}
      aria-label={typeof title === "string" ? title : undefined}
      className={`rounded-card border border-white/[0.07] bg-night-800 p-5 shadow-card sm:p-6 ${className}`}
    >
      {(title || actions) && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            {title && <h2 className="text-lg font-bold tracking-tight text-moon sm:text-xl">{title}</h2>}
            {description && <p className="mt-1 max-w-2xl text-sm leading-relaxed text-mist">{description}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

const NOTICE_TONES = {
  info: "border-white/12 bg-white/[0.04] text-mist",
  success: "border-glow-teal/35 bg-glow-teal/10 text-glow-teal-soft",
  warning: "border-glow-amber/40 bg-glow-amber/10 text-glow-amber-soft",
  error: "border-glow-red/40 bg-glow-red/10 text-glow-red-soft",
} as const;

export function Notice({
  tone = "info",
  children,
  className = "",
}: {
  tone?: keyof typeof NOTICE_TONES;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`rounded-2xl border px-4 py-3 text-sm leading-relaxed ${NOTICE_TONES[tone]} ${className}`}
    >
      {children}
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-card border border-dashed border-white/12 bg-night-900/50 px-6 py-10 text-center">
      <p className="text-base font-bold text-moon">{title}</p>
      {children && <div className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-mist">{children}</div>}
    </div>
  );
}

export function PageSkeleton({ label = "this page" }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" className="space-y-4">
      <div className="h-8 w-48 animate-pulse rounded-xl bg-night-700/70" />
      <div className="h-24 animate-pulse rounded-card bg-night-800/80" />
      <div className="h-24 animate-pulse rounded-card bg-night-800/60" />
      <span className="sr-only">Loading {label}…</span>
    </div>
  );
}

export function ChromeSkeleton() {
  return (
    <div className="flex min-h-dvh flex-col" role="status" aria-live="polite">
      <div className="border-b border-white/[0.06] bg-night-950/85">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between px-gutter">
          <span className="text-base font-extrabold tracking-tight text-moon">
            Bolo<span className="text-glow-teal">Line</span>
          </span>
          <span className="text-sm text-haze">Loading…</span>
        </div>
      </div>
      <div className="mx-auto w-full max-w-5xl flex-1 px-gutter py-8">
        <div className="h-8 w-40 animate-pulse rounded-xl bg-night-700/70" />
      </div>
    </div>
  );
}
