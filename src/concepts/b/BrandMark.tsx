// BoloLine mark for the night concept: a map pin whose head is a speech
// bubble carrying a voice wave.
export function BrandMark({ className = "cb-mark" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="cb-mark-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffb04a" />
          <stop offset="1" stopColor="#ff5ea8" />
        </linearGradient>
      </defs>
      <path d="M16 2c7.2 0 12 4.8 12 11.2 0 7.6-8.4 14.4-12 16.8C12.4 27.6 4 20.8 4 13.2 4 6.8 8.8 2 16 2z" fill="url(#cb-mark-g)" />
      <path d="M9.5 13.5c1.6-2.6 2.8-2.6 4 0s2.6 2.6 4 0 2.6-2.6 4-.4" fill="none" stroke="#05070f" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}
