/** BoloLine wordmark: a speech bubble holding a voice wave, then the name. */
export function LogoMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect width="64" height="64" rx="14" fill="#0d6e6e" />
      <path d="M16 20a6 6 0 0 1 6-6h20a6 6 0 0 1 6 6v14a6 6 0 0 1-6 6H30l-8 8v-8a6 6 0 0 1-6-6z" fill="#fffaf2" />
      <path
        d="M23 27c3-4 5-4 7 0s4 4 7 0 5-4 5-4"
        fill="none"
        stroke="#f2a516"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Logo({ tone = "dark" }: { tone?: "dark" | "light" }) {
  return (
    <span className="inline-flex items-center gap-2">
      <LogoMark />
      <span className={`text-xl font-extrabold tracking-tight ${tone === "light" ? "text-cream" : "text-ink"}`}>
        Bolo<span className={tone === "light" ? "text-marigold" : "text-teal-brand"}>Line</span>
      </span>
    </span>
  );
}
