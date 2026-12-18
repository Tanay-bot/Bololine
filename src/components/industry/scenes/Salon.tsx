import s from "../scene.module.css";
import { FlatPhone, Ringer, SceneDefs, SceneTop, d } from "./parts";

// A nail and hair salon mid-service: a bulb-ringed mirror, a client in the
// chair with foils in, scissors going, a hood dryer humming, a pedicure lamp
// over the nail station, and a phone buzzing on the table next to the polish.

const BULBS = Array.from({ length: 14 }, (_, i) => {
  const a = (i / 14) * Math.PI * 2 - Math.PI / 2;
  return { x: 176 + Math.cos(a) * 92, y: 132 + Math.sin(a) * 92 };
});
const POLISH = ["#ff5ea8", "#e0304e", "#ff8a6a", "#b05cff", "#e8c3a8"];

export function Salon({ id, fit = "xMidYMid slice" }: { id: string; fit?: string }) {
  return (
    <svg viewBox="0 0 480 360" className={s.svg} preserveAspectRatio={fit} aria-hidden="true" focusable="false">
      <defs>
        <SceneDefs id={id} />
        <linearGradient id={`${id}-wall`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0e0812" />
          <stop offset="0.7" stopColor="#1c0d1d" />
          <stop offset="1" stopColor="#120912" />
        </linearGradient>
        <linearGradient id={`${id}-mirror`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3a2c4c" />
          <stop offset="0.5" stopColor="#151223" />
          <stop offset="1" stopColor="#221a30" />
        </linearGradient>
        <radialGradient id={`${id}-bulb`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fff6ea" />
          <stop offset="0.35" stopColor="#ffd9c4" stopOpacity="0.9" />
          <stop offset="1" stopColor="#ff9ac8" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-pink`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffc2de" stopOpacity="0.5" />
          <stop offset="1" stopColor="#ff5ea8" stopOpacity="0" />
        </linearGradient>
        <pattern id={`${id}-floor`} width="40" height="20" patternUnits="userSpaceOnUse">
          <rect width="20" height="10" fill="#1b1220" />
          <rect x="20" y="10" width="20" height="10" fill="#1b1220" />
        </pattern>
      </defs>

      <rect width="480" height="360" fill={`url(#${id}-wall)`} />
      {/* wall stripes */}
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <rect key={i} x={i * 64} y="0" width="1" height="262" fill="#2c1830" />
      ))}

      {/* Hood dryer, humming */}
      <g>
        <path d="M18 70c0-26 70-26 70 0v18H18z" fill="#2c2433" stroke="#4d4258" />
        <rect x="14" y="86" width="78" height="8" rx="4" fill="#3a3044" />
        <rect x="50" y="94" width="6" height="168" fill="#2a2231" />
        <g className={s.air}>
          <path d="M30 100c4 6-4 10 0 16" className={s.airLine} />
          <path d="M52 102c4 6-4 10 0 16" className={s.airLine} style={d(0.5)} />
          <path d="M74 100c4 6-4 10 0 16" className={s.airLine} style={d(1)} />
        </g>
      </g>

      {/* Mirror ringed with bulbs */}
      <circle cx="176" cy="132" r="100" fill="#120c18" />
      <circle cx="176" cy="132" r="84" fill={`url(#${id}-mirror)`} stroke="#5a4766" strokeWidth="2" />
      <path d="M118 90l40-40M128 112l64-64M226 160l18-18" stroke="#fff" strokeOpacity="0.07" strokeWidth="6" strokeLinecap="round" />
      {BULBS.map((b, i) => (
        <g key={i}>
          <circle cx={b.x.toFixed(1)} cy={b.y.toFixed(1)} r="13" fill={`url(#${id}-bulb)`} className={s.bulb} style={d((i % 5) * 0.6)} />
          <circle cx={b.x.toFixed(1)} cy={b.y.toFixed(1)} r="3.6" fill="#fff4e6" />
        </g>
      ))}

      {/* Client in the chair: cape, foils in */}
      <g>
        <rect x="128" y="236" width="96" height="10" rx="5" fill="#26202c" />
        <rect x="170" y="246" width="10" height="30" fill="#2a2430" />
        <ellipse cx="176" cy="280" rx="36" ry="6" fill="#2a2430" />
        <path d="M128 240c0-46 16-74 48-74s48 28 48 74z" fill="#46263f" />
        <path d="M128 240c0-46 16-74 48-74" fill="none" className={s.rim} />
        <circle cx="176" cy="146" r="20" fill="#5a3546" />
        {[-14, -6, 2, 10].map((x, i) => (
          <rect key={x} x={176 + x} y={124 + (i % 2) * 4} width="7" height="14" rx="1.5" fill="#c9ccd6" transform={`rotate(${x} ${180 + x} 132)`} />
        ))}
      </g>

      {/* Stylist with scissors */}
      <g>
        <path d="M250 262c-2-54 4-96 26-100 20 0 28 40 26 100z" fill="#3a2234" />
        <path d="M302 262c2-60-6-100-26-100" fill="none" className={s.rim} />
        <circle cx="276" cy="140" r="16" fill="#4a2c3a" />
        <path d="M262 128c6-14 26-14 30 2-8-6-20-6-30-2z" fill="#140c12" />
        <path d="M256 186l-32-16" stroke="#2e1d26" strokeWidth="9" strokeLinecap="round" />
        <g transform="translate(220 166)">
          <g className={s.snipA}>
            <path d="M0 0l-18-6" stroke="#d8dbe3" strokeWidth="2.4" strokeLinecap="round" />
          </g>
          <g className={s.snipB}>
            <path d="M0 0l-18 4" stroke="#d8dbe3" strokeWidth="2.4" strokeLinecap="round" />
          </g>
          <circle cx="4" cy="-2" r="3" fill="none" stroke="#d8dbe3" strokeWidth="1.6" />
          <circle cx="4" cy="3" r="3" fill="none" stroke="#d8dbe3" strokeWidth="1.6" />
        </g>
        {/* snipped hair */}
        <path d="M196 170l-3 8M200 172l-1 7" stroke="#6a4b3a" strokeWidth="1.2" className={s.fall} />
      </g>

      {/* Nail station: lamp, polish, a hand, the buzzing phone */}
      <g>
        <path d="M340 92l30-34 30 10" stroke="#3a3040" strokeWidth="4" fill="none" strokeLinecap="round" />
        <path d="M386 66l26-4 6 18-22 8z" fill="#3c3246" />
        <path d="M398 84l-40 132h96L414 80z" fill={`url(#${id}-pink)`} />
        <rect x="320" y="216" width="160" height="12" rx="3" fill="#2b2232" />
        <rect x="320" y="216" width="160" height="1.4" fill="#6a5576" />
        <rect x="320" y="228" width="160" height="40" fill="#1a1320" />
        {/* towel and hand */}
        <rect x="372" y="206" width="56" height="12" rx="4" fill="#efe4ee" opacity="0.85" />
        <path d="M380 210c10-6 26-6 34-2 4 2 4 6 0 7l-34 1c-4-1-4-4 0-6z" fill="#c48a6c" />
        {[0, 1, 2, 3].map((i) => (
          <rect key={i} x={404 + i * 3.2} y={203 + (i === 0 ? 2 : 0)} width="2.6" height="6" rx="1.2" fill="#c48a6c" />
        ))}
        {[0, 1, 2, 3].map((i) => (
          <rect key={i} x={404.3 + i * 3.2} y={203 + (i === 0 ? 2 : 0)} width="2" height="2.6" rx="1" fill="#ff5ea8" className={i === 3 ? s.sparkle : undefined} />
        ))}
        {POLISH.map((c, i) => (
          <g key={c} transform={`translate(${334 + i * 10} 202)`}>
            <rect x="-3.5" y="0" width="7" height="12" rx="2" fill={c} />
            <rect x="-1.5" y="-7" width="3" height="7" rx="1" fill="#0e0b10" />
          </g>
        ))}
        <Ringer id={id} x={454} y={208} scale={1.1}>
          <FlatPhone />
        </Ringer>
      </g>

      {/* Floor */}
      <rect x="0" y="268" width="480" height="92" fill="#0e0a12" />
      <rect x="0" y="268" width="480" height="92" fill={`url(#${id}-floor)`} opacity="0.6" />
      <rect x="0" y="268" width="480" height="1.4" fill="#3a2a40" />

      <SceneTop id={id} />
    </svg>
  );
}
