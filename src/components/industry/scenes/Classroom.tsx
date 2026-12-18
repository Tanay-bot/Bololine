import s from "../scene.module.css";
import { FlatPhone, Ringer, SceneDefs, SceneTop } from "./parts";

// A tutoring center mid-class at dusk: a chalkboard with a fraction being
// worked out, the wall clock at 4:55, a hand going up, and the phone buzzing
// on the teacher's desk.

export function Classroom({ id, fit = "xMidYMid slice" }: { id: string; fit?: string }) {
  // 4:55 on the clock
  const hour = (4 + 55 / 60) * 30;
  const minute = 55 * 6;
  return (
    <svg viewBox="0 0 480 360" className={s.svg} preserveAspectRatio={fit} aria-hidden="true" focusable="false">
      <defs>
        <SceneDefs id={id} />
        <linearGradient id={`${id}-wall`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#070d14" />
          <stop offset="0.7" stopColor="#0d1722" />
          <stop offset="1" stopColor="#09111a" />
        </linearGradient>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#141d3c" />
          <stop offset="0.6" stopColor="#4a2f5c" />
          <stop offset="1" stopColor="#d9784a" />
        </linearGradient>
        <linearGradient id={`${id}-board`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#123029" />
          <stop offset="1" stopColor="#0c211c" />
        </linearGradient>
        <radialGradient id={`${id}-screen`} cx="0.5" cy="0" r="1">
          <stop offset="0" style={{ stopColor: "var(--lang)" }} stopOpacity="0.5" />
          <stop offset="1" style={{ stopColor: "var(--lang)" }} stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="480" height="360" fill={`url(#${id}-wall)`} />

      {/* Window at dusk */}
      <rect x="352" y="110" width="104" height="88" rx="3" fill={`url(#${id}-sky)`} />
      <path d="M352 186h12v-10h10v-14h8v20h10v-8h14v12h10v-18h12v12h12v10h16v8H352z" fill="#0a0e18" />
      <path d="M404 110v88M352 154h104" stroke="#1c2633" strokeWidth="4" />
      <rect x="352" y="110" width="104" height="88" rx="3" fill="none" stroke="#24303e" strokeWidth="5" />
      <circle cx="430" cy="128" r="1.2" fill="#fff" opacity="0.8" />
      <circle cx="372" cy="122" r="0.9" fill="#fff" opacity="0.6" />

      {/* Clock: 4:55 */}
      <g transform="translate(402 62)">
        <circle r="26" fill="#e9edf2" stroke="#2a3442" strokeWidth="4" />
        {Array.from({ length: 12 }, (_, i) => (
          <rect key={i} x="-0.8" y="-22" width="1.6" height={i % 3 ? 3 : 5} fill="#2a3442" transform={`rotate(${i * 30})`} />
        ))}
        <rect x="-1.6" y="-13" width="3.2" height="15" rx="1.6" fill="#141a22" transform={`rotate(${hour})`} />
        <rect x="-1.1" y="-20" width="2.2" height="22" rx="1.1" fill="#141a22" transform={`rotate(${minute})`} />
        <g className={s.tick}>
          <rect x="-0.5" y="-21" width="1" height="25" fill="#e0304e" />
        </g>
        <circle r="2.2" fill="#e0304e" />
      </g>

      {/* Chalkboard */}
      <rect x="28" y="44" width="290" height="156" rx="4" fill="#3a2a1e" />
      <rect x="36" y="52" width="274" height="140" rx="2" fill={`url(#${id}-board)`} />
      <g className={s.chalk} fill="none" stroke="#e6efe9" strokeWidth="2.2" strokeLinecap="round">
        {/* a pie in quarters, three shaded */}
        <circle cx="86" cy="104" r="26" />
        <path d="M86 78v52M60 104h52" />
        <path d="M86 104L86 78A26 26 0 0 1 112 104z" fill="#e6efe9" fillOpacity="0.25" stroke="none" />
        <path d="M86 104L112 104A26 26 0 0 1 86 130z" fill="#e6efe9" fillOpacity="0.25" stroke="none" />
        <path d="M86 104L86 130A26 26 0 0 1 60 104z" fill="#e6efe9" fillOpacity="0.25" stroke="none" />
        {/* number line */}
        <path d="M54 162h236" />
        {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
          <path key={i} d={`M${62 + i * 27} 156v12`} strokeWidth={i % 4 === 0 ? 2.4 : 1.4} />
        ))}
        <path d="M224 150c4-10 26-10 30 0" className={s.draw} pathLength={100} style={{ stroke: "var(--lang)" }} />
      </g>
      <g fill="#e6efe9" fontFamily="var(--font-serif)" fontStyle="italic" fontSize="24">
        <text x="134" y="98">3/4 + 1/8</text>
        <text x="134" y="130">= 6/8 + 1/8</text>
        <text x="236" y="130" style={{ fill: "var(--lang)" }} className={s.answer}>
          = 7/8
        </text>
      </g>
      <rect x="40" y="192" width="80" height="5" rx="2" fill="#4a3826" />
      <rect x="64" y="189" width="12" height="3" rx="1" fill="#f2f2ea" />

      {/* Teacher at the board, pointing */}
      <g>
        <path d="M296 270c0-58 6-90 26-94s30 34 28 94z" fill="#152030" />
        <path d="M350 270c2-60-8-94-28-94" fill="none" className={s.rim} />
        <circle cx="322" cy="158" r="15" fill="#1b2738" />
        <path d="M308 152c0-14 24-18 28-2-8-4-20-4-28 2z" fill="#0a0f16" />
        <g className={s.point}>
          <path d="M302 196l-36-34" stroke="#1b2738" strokeWidth="8" strokeLinecap="round" />
          <path d="M266 162l-8-8" stroke="#d8c7a0" strokeWidth="2" strokeLinecap="round" />
        </g>
      </g>

      {/* Teacher's desk with books, mug and the buzzing phone */}
      <g>
        <rect x="340" y="236" width="140" height="10" rx="2" fill="#2c2218" />
        <rect x="350" y="246" width="120" height="40" fill="#1b150f" />
        <rect x="350" y="224" width="40" height="6" rx="1" fill="#4fdcff" opacity="0.7" />
        <rect x="352" y="218" width="36" height="6" rx="1" fill="#e0304e" opacity="0.7" />
        <rect x="348" y="230" width="44" height="6" rx="1" fill="#e8c23a" opacity="0.7" />
        <rect x="402" y="220" width="14" height="16" rx="3" fill="#d9dee6" />
        <path d="M416 224c6 0 6 8 0 8" stroke="#d9dee6" strokeWidth="2" fill="none" />
        <path d="M406 214c-3-5 3-7 0-12M412 214c-3-5 3-7 0-12" className={s.steam} />
        <Ringer id={id} x={448} y={230} scale={1.1}>
          <FlatPhone />
        </Ringer>
      </g>

      {/* Students from behind, one hand up, one laptop glowing */}
      <g>
        {[
          { x: 70, hand: false, laptop: true },
          { x: 170, hand: true, laptop: false },
          { x: 262, hand: false, laptop: false },
        ].map((st) => (
          <g key={st.x}>
            {st.laptop && <path d={`M${st.x - 30} 300l12-34h36l12 34z`} fill={`url(#${id}-screen)`} />}
            {st.hand && (
              <g className={s.raise}>
                <path d={`M${st.x + 18} 282l10-52`} stroke="#1a2534" strokeWidth="9" strokeLinecap="round" />
                <circle cx={st.x + 28} cy="226" r="5.5" fill="#1a2534" />
              </g>
            )}
            <path d={`M${st.x - 34} 330c0-34 14-50 34-50s34 16 34 50z`} fill="#121b28" />
            <path d={`M${st.x - 34} 330c0-34 14-50 34-50s34 16 34 50`} fill="none" className={s.rim} />
            <circle cx={st.x} cy="266" r="17" fill="#0f1722" />
          </g>
        ))}
        <rect x="0" y="322" width="480" height="38" fill="#0a0f16" />
        <rect x="0" y="322" width="480" height="1.4" fill="#253242" />
      </g>

      <SceneTop id={id} />
    </svg>
  );
}
