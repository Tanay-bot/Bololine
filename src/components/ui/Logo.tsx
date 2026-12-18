/** The BoloLine mark: a voice line in a rounded tile, teal → amber. */
export function LogoMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="bl-mark-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5eead4" />
          <stop offset="1" stopColor="#ffb547" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="30" height="30" rx="9" fill="#0c0f16" stroke="url(#bl-mark-grad)" strokeOpacity=".75" />
      <path
        d="M7 16h2.5l2-5 3 10 3-13 2.6 11 1.6-3H25"
        fill="none"
        stroke="url(#bl-mark-grad)"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Mark + wordmark. Wrap in a Link yourself; give that link aria-label="BoloLine home". */
export function Logo({ size = "md", className = "" }: { size?: "sm" | "md" | "lg"; className?: string }) {
  const mark = size === "sm" ? "h-6 w-6" : size === "lg" ? "h-10 w-10" : "h-8 w-8";
  const text = size === "sm" ? "text-base" : size === "lg" ? "text-2xl" : "text-[1.15rem]";
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark className={mark} />
      <span className={`${text} font-extrabold tracking-tight text-moon`}>
        Bolo<span className="text-glow-teal">Line</span>
      </span>
    </span>
  );
}
