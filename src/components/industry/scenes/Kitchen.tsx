import s from "../scene.module.css";
import { Ringer, SceneDefs, SceneTop, d } from "./parts";

// Spice Garden's kitchen at the dinner rush: a full ticket rail, heat lamps
// over the pass, a wok on a big flame, steam off fresh plates, and the wall
// phone ringing where nobody can reach it.

const TICKETS = [
  { x: 34, h: 58, r: -2 },
  { x: 74, h: 50, r: 1.5 },
  { x: 112, h: 64, r: -1 },
  { x: 152, h: 46, r: 2 },
  { x: 190, h: 60, r: -1.5 },
  { x: 230, h: 54, r: 1 },
  { x: 270, h: 62, r: -2.5 },
  { x: 310, h: 48, r: 1.5 },
  { x: 348, h: 56, r: -1 },
];

function Plate({ x, food }: { x: number; food: "curry" | "naan" | "rice" }) {
  return (
    <g transform={`translate(${x} 226)`}>
      <ellipse cx="0" cy="0" rx="24" ry="6.5" fill="#e9e2d6" />
      <ellipse cx="0" cy="-0.6" rx="18" ry="4.4" fill="#cfc6b8" />
      {food === "curry" && (
        <>
          <ellipse cx="0" cy="-2" rx="15" ry="4.2" fill="#d4561e" />
          <ellipse cx="-3" cy="-3" rx="6" ry="1.6" fill="#f08a3a" />
          <circle cx="5" cy="-3" r="1.2" fill="#f7e9cf" />
          <circle cx="-7" cy="-2" r="0.9" fill="#4c8a3a" />
        </>
      )}
      {food === "naan" && (
        <>
          <path d="M-16 -2c4-7 24-8 31-2 2 3-6 5-15 5s-18-1-16-3z" fill="#d9a059" />
          <circle cx="-5" cy="-3.5" r="1.4" fill="#8c5520" />
          <circle cx="4" cy="-4.5" r="1.1" fill="#8c5520" />
        </>
      )}
      {food === "rice" && (
        <>
          <path d="M-13 -1c1-8 25-8 26 0z" fill="#f3e3b5" />
          <path d="M-6 -6c2-1 4-1 5 0" stroke="#e7c36a" strokeWidth="1.2" fill="none" />
        </>
      )}
      <g className={s.steamGroup}>
        <path d="M-6 -8c-4-6 4-10 0-16s4-10 0-16" className={s.steam} />
        <path d="M4 -8c-4-6 4-10 0-16s4-10 0-16" className={s.steam} style={d(1.1)} />
        <path d="M-1 -10c-4-6 4-10 0-16" className={s.steam} style={d(2)} />
      </g>
    </g>
  );
}

export function Kitchen({ id, fit = "xMidYMid slice" }: { id: string; fit?: string }) {
  return (
    <svg viewBox="0 0 480 360" className={s.svg} preserveAspectRatio={fit} aria-hidden="true" focusable="false">
      <defs>
        <SceneDefs id={id} />
        <linearGradient id={`${id}-wall`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0d0810" />
          <stop offset="0.6" stopColor="#1d1015" />
          <stop offset="1" stopColor="#120a0d" />
        </linearGradient>
        <pattern id={`${id}-tile`} width="22" height="14" patternUnits="userSpaceOnUse">
          <rect width="22" height="14" fill="none" stroke="#3a2229" strokeWidth="0.8" />
        </pattern>
        <radialGradient id={`${id}-fire`} cx="0.5" cy="1" r="0.8">
          <stop offset="0" stopColor="#fff3c4" />
          <stop offset="0.35" stopColor="#ffb547" />
          <stop offset="0.75" stopColor="#ff5a1f" />
          <stop offset="1" stopColor="#ff5a1f" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-glowfire`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ff8a3a" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ff8a3a" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Wall and backsplash */}
      <rect width="480" height="360" fill={`url(#${id}-wall)`} />
      <rect x="0" y="118" width="480" height="104" fill={`url(#${id}-tile)`} opacity="0.7" />

      {/* Ticket rail: the rush, in paper */}
      <rect x="20" y="30" width="370" height="5" rx="2" fill="#5b5260" />
      <rect x="20" y="30" width="370" height="1.2" fill="#a59cab" />
      {TICKETS.map((t, i) => (
        <g key={i} className={s.swing} style={d(i * 0.37, { transformOrigin: "50% 0" })}>
          <g transform={`rotate(${t.r} ${t.x + 14} 34)`}>
            <path
              d={`M${t.x} 34h28v${t.h}l-3.5 3-3.5-3-3.5 3-3.5-3-3.5 3-3.5-3-3.5 3-3.5-3z`}
              fill="#efe6d6"
              opacity="0.9"
            />
            <rect x={t.x + 4} y="40" width="14" height="2.2" rx="1" fill="#2b2320" />
            {[0, 1, 2, 3].slice(0, 2 + (i % 3)).map((k) => (
              <rect key={k} x={t.x + 4} y={47 + k * 6} width={10 + ((i + k * 5) % 12)} height="1.6" rx="0.8" fill="#8a7f70" />
            ))}
            {i % 3 === 0 && <rect x={t.x + 4} y={t.h + 22} width="12" height="5" rx="1" fill="#c8402a" opacity="0.8" />}
          </g>
        </g>
      ))}

      {/* Cooks behind the pass */}
      <g>
        {/* cook 1: tossing the wok */}
        <path d="M118 222c0-38 10-60 34-62s36 22 36 62z" fill="#231a20" />
        <path d="M118 222c0-38 10-60 34-62" fill="none" className={s.rim} />
        <circle cx="152" cy="140" r="14" fill="#2a1f22" />
        <path d="M138 130c-2-14 6-22 14-20 6-8 18-6 20 4 8 2 8 14 0 16z" fill="#e8e2d8" />
        <path d="M140 132h26" stroke="#c9c1b4" strokeWidth="2" />
        <g className={s.toss}>
          <path d="M176 176l30 12" stroke="#2a1f22" strokeWidth="9" strokeLinecap="round" />
          <path d="M196 184c8 14 40 14 48 0z" fill="#26222a" stroke="#56505e" strokeWidth="1.2" />
          <path d="M240 184l14-6" stroke="#3a3440" strokeWidth="4" strokeLinecap="round" />
        </g>
        {/* tossed food */}
        <g className={s.flyGroup}>
          <circle cx="214" cy="176" r="2.4" fill="#f08a3a" className={s.fly} />
          <circle cx="222" cy="174" r="2" fill="#ffcf6a" className={s.fly} style={d(0.15)} />
          <circle cx="228" cy="177" r="1.8" fill="#7cc35a" className={s.fly} style={d(0.3)} />
        </g>
        {/* the flame */}
        <circle cx="220" cy="204" r="40" fill={`url(#${id}-glowfire)`} className={s.flicker} />
        <path d="M204 214c2-14 8-10 10-22 6 10 4 14 8 18 2-10 8-12 10-18 4 12 4 18 2 22z" fill={`url(#${id}-fire)`} className={s.flame} />

        {/* cook 2: plating */}
        <path d="M316 222c0-34 8-54 30-56s32 20 32 56z" fill="#21181e" />
        <path d="M378 222c0-36-10-56-32-56" fill="none" className={s.rim} />
        <circle cx="346" cy="150" r="13" fill="#291e22" />
        <path d="M334 140c-2-12 4-18 12-16 6-6 16-4 17 4 7 2 6 12-1 13z" fill="#e8e2d8" />
        <path d="M334 186l-20 22" stroke="#291e22" strokeWidth="8" strokeLinecap="round" />
      </g>

      {/* Heat lamps and their light */}
      {[96, 236, 330].map((x, i) => (
        <g key={x}>
          <path d={`M${x - 36} 220L${x - 10} 108h20L${x + 36} 220z`} fill={`url(#${id}-cone)`} />
          <line x1={x} y1="0" x2={x} y2="92" stroke="#2c262f" strokeWidth="2" />
          <path d={`M${x - 16} 108l6-16h20l6 16z`} fill="#38303c" />
          <rect x={x - 16} y="106" width="32" height="3" rx="1.5" fill="#ffcf8a" className={s.lampEdge} style={d(i * 0.8)} />
        </g>
      ))}

      {/* The pass: stainless shelf with plates up */}
      <rect x="0" y="228" width="480" height="20" fill={`url(#${id}-steel)`} />
      <rect x="0" y="228" width="480" height="1.4" fill="#8f8796" opacity="0.8" />
      <Plate x={84} food="curry" />
      <Plate x={130} food="naan" />
      <Plate x={252} food="curry" />
      <Plate x={312} food="rice" />

      {/* Wall phone by the door, ringing out of reach */}
      <g>
        <rect x="410" y="96" width="48" height="96" rx="6" fill="#140e12" stroke="#2c2228" />
        <Ringer id={id} x={434} y={144}>
          <rect x="-12" y="-22" width="24" height="44" rx="5" fill="#2b2530" stroke="#4f4757" />
          <rect x="-8" y="-17" width="16" height="9" rx="2" className={s.screen} />
          <path d="M-17 -16c-4 0-5 6-5 16s1 16 5 16" stroke="#3d3545" strokeWidth="5" fill="none" strokeLinecap="round" />
          <path d="M-19 16c-2 6 4 8 2 14s4 8 2 14 4 8 2 14" stroke="#3d3545" strokeWidth="1.4" fill="none" />
          {[0, 1, 2].map((r) =>
            [0, 1, 2].map((c) => <rect key={`${r}${c}`} x={-7 + c * 5} y={-3 + r * 5} width="3.4" height="3" rx="0.8" fill="#5a5262" />),
          )}
        </Ringer>
      </g>

      {/* Foreground counter */}
      <path d="M0 300h480v60H0z" fill="#09060a" />
      <path d="M0 300h480" stroke="#3a2a30" strokeWidth="1.2" />
      <rect x="0" y="248" width="480" height="52" fill="#0f0a0e" />
      {/* order printer with a ticket curling out */}
      <g transform="translate(36 262)">
        <rect width="54" height="30" rx="5" fill="#1d181f" stroke="#3a333e" />
        <rect x="10" y="-2" width="34" height="4" rx="1" fill="#0b090c" />
        <path d="M14 0c0-18 4-30 14-34h10c-8 4-12 16-12 34z" fill="#efe6d6" opacity="0.9" className={s.print} />
        <circle cx="46" cy="22" r="2.4" className={s.led} />
      </g>

      <SceneTop id={id} />
    </svg>
  );
}
