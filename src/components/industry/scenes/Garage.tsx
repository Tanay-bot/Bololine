import s from "../scene.module.css";
import { FlatPhone, Ringer, SceneDefs, SceneTop, d } from "./parts";

// An auto shop bay: buzzing tube lights, a pegboard of tools, a sedan up on
// jack stands with a pair of legs sticking out from under it, sparks from the
// work light, and the phone rattling on top of the tool chest.

const SPARKS = [
  { x: 0, y: 0, r: -160 },
  { x: 0, y: 0, r: -140 },
  { x: 0, y: 0, r: -120 },
  { x: 0, y: 0, r: -170 },
  { x: 0, y: 0, r: -150 },
];

export function Garage({ id, fit = "xMidYMid slice" }: { id: string; fit?: string }) {
  return (
    <svg viewBox="0 0 480 360" className={s.svg} preserveAspectRatio={fit} aria-hidden="true" focusable="false">
      <defs>
        <SceneDefs id={id} />
        <linearGradient id={`${id}-wall`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#090c12" />
          <stop offset="0.7" stopColor="#121722" />
          <stop offset="1" stopColor="#0c1018" />
        </linearGradient>
        <pattern id={`${id}-peg`} width="10" height="10" patternUnits="userSpaceOnUse">
          <rect width="10" height="10" fill="#1a1f2a" />
          <circle cx="5" cy="5" r="1.1" fill="#0b0e14" />
        </pattern>
        <linearGradient id={`${id}-tube`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#dff3ff" stopOpacity="0.28" />
          <stop offset="1" stopColor="#dff3ff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}-body`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3a4868" />
          <stop offset="0.55" stopColor="#232c44" />
          <stop offset="1" stopColor="#141a28" />
        </linearGradient>
        <radialGradient id={`${id}-work`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fff2b8" stopOpacity="0.8" />
          <stop offset="0.4" stopColor="#ffe066" stopOpacity="0.35" />
          <stop offset="1" stopColor="#ffe066" stopOpacity="0" />
        </radialGradient>
        <pattern id={`${id}-hazard`} width="16" height="8" patternUnits="userSpaceOnUse" patternTransform="skewX(-40)">
          <rect width="8" height="8" fill="#e8c23a" />
          <rect x="8" width="8" height="8" fill="#15130c" />
        </pattern>
      </defs>

      <rect width="480" height="360" fill={`url(#${id}-wall)`} />

      {/* Tube lights */}
      {[90, 330].map((x, i) => (
        <g key={x}>
          <path d={`M${x - 70} 26h140l60 240H${x - 130}z`} fill={`url(#${id}-tube)`} />
          <rect x={x - 70} y="18" width="140" height="7" rx="3.5" fill="#eaf6ff" className={i === 1 ? s.buzz : undefined} />
          <rect x={x - 74} y="14" width="148" height="5" rx="2" fill="#2a303c" />
        </g>
      ))}

      {/* Pegboard with tools */}
      <rect x="40" y="64" width="250" height="96" rx="4" fill={`url(#${id}-peg)`} />
      <g fill="none" stroke="#6b7387" strokeWidth="4" strokeLinecap="round">
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i} transform={`translate(${62 + i * 18} 78)`}>
            <path d={`M0 0v${34 + i * 6}`} />
            <circle cx="0" cy="-2" r="5" strokeWidth="3" />
          </g>
        ))}
        <path d="M170 80l40 0M190 80v52" strokeWidth="6" stroke="#4d5568" />
        <path d="M232 76c14 0 14 18 0 18v40" stroke="#c0392b" strokeWidth="5" />
        <path d="M262 80v56" stroke="#e8c23a" strokeWidth="7" />
      </g>

      {/* Tire stack */}
      <g>
        {[0, 1, 2].map((i) => (
          <g key={i}>
            <ellipse cx="34" cy={252 - i * 22} rx="30" ry="11" fill="#14161c" stroke="#2c303a" strokeWidth="2" />
            <ellipse cx="34" cy={252 - i * 22} rx="12" ry="4" fill="#07080b" />
          </g>
        ))}
      </g>

      {/* The car, up on stands */}
      <g>
        <rect x="134" y="244" width="8" height="34" fill="#3c4250" />
        <rect x="330" y="244" width="8" height="34" fill="#3c4250" />
        <path
          d="M86 238c0-14 6-22 20-26l46-10c18-22 40-36 80-36h50c30 0 50 14 72 36l40 8c14 4 20 12 20 24v10c0 6-4 10-10 10H96c-6 0-10-4-10-10z"
          fill={`url(#${id}-body)`}
        />
        <path d="M152 202c18-22 40-36 80-36h50c30 0 50 14 72 36" fill="none" className={s.rimStrong} />
        <path d="M166 202c14-16 32-26 60-26h20v26z" fill="#2c3a58" opacity="0.9" />
        <path d="M256 176h24c22 0 38 10 54 26h-78z" fill="#2c3a58" opacity="0.9" />
        <path d="M180 196l14-14M276 196l12-12" stroke="#fff" strokeOpacity="0.14" strokeWidth="4" strokeLinecap="round" />
        <rect x="392" y="214" width="16" height="7" rx="3" fill="#fff4cf" className={s.headlight} />
        <rect x="88" y="214" width="10" height="6" rx="2" fill="#ff4d6a" opacity="0.8" />
        {[150, 330].map((x) => (
          <g key={x}>
            <circle cx={x} cy="248" r="24" fill="#08090c" />
            <circle cx={x} cy="248" r="12" fill="#3a404c" />
            <circle cx={x} cy="248" r="4" fill="#0e1015" />
          </g>
        ))}
      </g>

      {/* Under the car: work light, sparks, the mechanic's legs sticking out on a creeper */}
      <ellipse cx="190" cy="276" rx="86" ry="16" fill={`url(#${id}-work)`} className={s.flicker} />
      <g transform="translate(206 272)">
        {SPARKS.map((sp, i) => (
          <g key={i} transform={`rotate(${sp.r + 140})`}>
            <line x1="0" y1="0" x2="10" y2="0" className={s.spark} style={d(i * 0.17)} />
          </g>
        ))}
      </g>
      <g>
        <rect x="56" y="282" width="150" height="7" rx="3" fill="#b3402e" />
        <circle cx="70" cy="292" r="3.6" fill="#111" />
        <circle cx="190" cy="292" r="3.6" fill="#111" />
        {/* straight leg */}
        <path d="M126 279H46" stroke="#34466a" strokeWidth="10" strokeLinecap="round" />
        <path d="M44 270l-10 0-2 14h12z" fill="#17191f" />
        {/* bent leg */}
        <g className={s.knee}>
          <path d="M128 276L92 258L60 274" stroke="#3c5078" strokeWidth="10" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M60 266l-12 -2-2 14 14 0z" fill="#17191f" />
        </g>
        <path d="M128 276h40" stroke="#34466a" strokeWidth="12" strokeLinecap="round" />
      </g>

      {/* Tool chest with the phone on top */}
      <g>
        <rect x="396" y="188" width="76" height="92" rx="4" fill="#7a1f26" />
        <rect x="396" y="188" width="76" height="2" fill="#c64a50" />
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i}>
            <rect x="400" y={196 + i * 16} width="68" height="13" rx="2" fill="#5e161c" />
            <rect x="420" y={201 + i * 16} width="28" height="2.4" rx="1.2" fill="#c9ced8" />
          </g>
        ))}
        <Ringer id={id} x={432} y={182} scale={1.1}>
          <FlatPhone />
        </Ringer>
      </g>

      {/* Floor, hazard line, oil drip */}
      <rect x="0" y="280" width="480" height="80" fill="#0b0d12" />
      <rect x="0" y="280" width="480" height="1.4" fill="#2e3442" />
      <rect x="0" y="330" width="480" height="7" fill={`url(#${id}-hazard)`} opacity="0.55" />
      <ellipse cx="210" cy="300" rx="34" ry="5" fill="#05060a" opacity="0.8" />
      <circle cx="214" cy="262" r="2" fill="#0a0a0a" className={s.drip} />

      <SceneTop id={id} />
    </svg>
  );
}
