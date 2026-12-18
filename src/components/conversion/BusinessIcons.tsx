// Line icons for the five business types in the waitlist form. Decorative:
// each card has a visible text label.

const common = {
  viewBox: "0 0 48 48",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2.4,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

export function BusinessIcon({ type, className }: { type: string; className?: string }) {
  switch (type) {
    case "restaurant":
      return (
        <svg {...common} className={className}>
          <path d="M8 26h32a16 16 0 0 1-32 0Z" />
          <path d="M14 40h20" />
          <path data-steam d="M18 19c-2-3 2-4 0-8M24 19c-2-3 2-4 0-8M30 19c-2-3 2-4 0-8" />
        </svg>
      );
    case "salon":
      return (
        <svg {...common} className={className}>
          <circle cx="13" cy="35" r="5.5" />
          <circle cx="35" cy="35" r="5.5" />
          <path data-blade d="M17 31 36 8M31 31 12 8" />
        </svg>
      );
    case "auto_shop":
      return (
        <svg {...common} className={className}>
          <path d="M8 30l3-9a4 4 0 0 1 3.8-3h18.4a4 4 0 0 1 3.8 3l3 9" />
          <rect x="6" y="29" width="36" height="9" rx="3" />
          <circle data-wheel cx="15" cy="38.5" r="3.5" />
          <circle data-wheel cx="33" cy="38.5" r="3.5" />
          <path d="M18 23h12" />
        </svg>
      );
    case "tutoring":
      return (
        <svg {...common} className={className}>
          <path d="M24 14c-5-4-11-4-16-2v24c5-2 11-2 16 2 5-4 11-4 16-2V12c-5-2-11-2-16 2Z" />
          <path d="M24 14v24" />
          <path data-spark d="M36 4v5M33.5 6.5h5" />
        </svg>
      );
    default:
      return (
        <svg {...common} className={className}>
          <path d="M8 18l3-9h26l3 9" />
          <path d="M8 18c0 3 2.5 5 5.3 5S18.7 21 18.7 18c0 3 2.4 5 5.3 5s5.3-2 5.3-5c0 3 2.4 5 5.3 5S40 21 40 18" />
          <path d="M11 23v16h26V23" />
          <path data-door d="M21 39v-9h6v9" />
        </svg>
      );
  }
}
