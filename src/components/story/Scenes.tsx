import type { CSSProperties } from "react";
import { getIndustry } from "@/lib/industries";
import { LANGUAGES } from "@/lib/options";
import { DEMO_CALLS } from "@/components/ui/call-script";
import { LogoMark } from "@/components/ui/Logo";
import s from "./story.module.css";

// The four illustrated scenes of the /how-it-works story. Pure markup and
// CSS: a scene "plays" when it has data-on (set by StoryDriver on the sticky
// stage, and always set on the still figures of the stacked layout). Every
// size inside is in em, and the canvas sets font-size in container units, so
// a scene scales as one picture from a 280px phone to a 700px desktop stage.
// Decorative: the step text next to it carries the meaning.

const spice = DEMO_CALLS[0];
const sample = getIndustry("restaurants").sample;
const greeting = sample.lines[0];
const callerLine = sample.lines[1];
const answer = sample.lines[2];
const hindi = LANGUAGES.find((l) => l.code === "hi")!;

/** Highlights the "I'm … AI assistant." sentence of a greeting. */
function honest(text: string) {
  const m = text.match(/I’m [^.]*AI assistant\./);
  if (!m || m.index === undefined) return text;
  return (
    <>
      {text.slice(0, m.index)}
      <mark className={s.s3Mark}>{m[0]}</mark>
      {text.slice(m.index + m[0].length)}
    </>
  );
}

const d = (i: number) => ({ "--i": i }) as CSSProperties;

type SceneProps = { on?: boolean; className?: string };

function Scene({ n, on, className = "", children }: SceneProps & { n: number; children: React.ReactNode }) {
  return (
    <div className={`${s.scene} ${className}`} data-scene={n} data-on={on ? "" : undefined} aria-hidden="true">
      {children}
    </div>
  );
}

/* ---------- 1 · The setup visit ---------- */

function Storefront() {
  return (
    <svg className={s.shop} viewBox="0 28 400 182" preserveAspectRatio="xMidYMax slice" focusable="false">
      <defs>
        <linearGradient id="st-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#140f2e" />
          <stop offset="0.6" stopColor="#3b1d3d" />
          <stop offset="1" stopColor="#7a3a2c" />
        </linearGradient>
        <linearGradient id="st-room" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe0ad" />
          <stop offset="1" stopColor="#ff9a4a" />
        </linearGradient>
        <pattern id="st-stripes" width="22" height="30" patternUnits="userSpaceOnUse">
          <rect width="11" height="30" fill="#c2381f" />
          <rect x="11" width="11" height="30" fill="#f1a32a" />
        </pattern>
        <radialGradient id="st-sun" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffcf8a" stopOpacity="0.9" />
          <stop offset="1" stopColor="#ffcf8a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="400" height="210" fill="url(#st-sky)" />
      <circle cx="330" cy="150" r="70" fill="url(#st-sun)" opacity="0.5" />
      <path d="M0 150h30v-14h26v10h30v-18h34v22h200v-16h30v12h50v4H0z" fill="#1a1232" />
      {/* building */}
      <rect x="40" y="70" width="320" height="120" fill="#20173b" />
      <rect x="34" y="62" width="332" height="12" fill="#2c2148" />
      {/* sign */}
      <rect x="98" y="80" width="204" height="30" rx="4" fill="#0f0a20" />
      <text x="200" y="101" textAnchor="middle" className={s.shopSign}>
        Spice Garden
      </text>
      {/* awning */}
      <path d="M90 114h220l10 18H80z" fill="url(#st-stripes)" />
      <path d="M80 132q7 7 14 0t14 0 14 0 14 0 14 0 14 0 14 0 14 0 14 0 14 0 14 0 14 0 14 0 14 0 14 0 14 0 14 0z" fill="#8f2414" />
      {/* window */}
      <rect x="98" y="138" width="140" height="52" fill="url(#st-room)" />
      <g fill="#7a3216" opacity="0.85">
        <circle cx="200" cy="156" r="6" />
        <path d="M190 182c0-12 4-18 10-18s10 6 10 18z" />
      </g>
      <rect x="98" y="178" width="140" height="12" fill="#4a1f12" />
      <path d="M98 138h140v52H98zM168 138v40" fill="none" stroke="#2a1f48" strokeWidth="4" />
      {/* door, with the owner waving */}
      <rect x="252" y="134" width="48" height="56" fill="#ff9f52" opacity="0.9" />
      <g className={s.owner}>
        <circle cx="276" cy="152" r="7" fill="#3a170c" />
        <path d="M264 190c0-18 5-28 12-28s12 10 12 28z" fill="#3a170c" />
        <path d="M287 170l9-12" stroke="#3a170c" strokeWidth="4" strokeLinecap="round" />
      </g>
      <path d="M252 134h48v56h-48z" fill="none" stroke="#2a1f48" strokeWidth="4" />
      {/* sidewalk */}
      <rect y="190" width="400" height="20" fill="#120c22" />
      <rect y="190" width="400" height="1.5" fill="#4a3a74" />
      {/* the two students, walking up with a tablet */}
      <g className={s.students}>
        <g fill="#0b2b2a" stroke="#5eead4" strokeWidth="1.4">
          <circle cx="200" cy="160" r="7" />
          <path d="M188 192c0-16 5-24 12-24s12 8 12 24z" />
          <circle cx="226" cy="163" r="6.5" />
          <path d="M215 192c0-14 5-21 11-21s11 7 11 21z" />
        </g>
        <rect x="231" y="174" width="10" height="13" rx="1.5" fill="#5eead4" transform="rotate(-12 236 180)" />
      </g>
    </svg>
  );
}

const LOADS = ["Hours", "Menu", "Prices", "Common questions"];

export function SceneSetup(props: SceneProps) {
  return (
    <Scene n={1} {...props}>
      <div className={s.s1Top}>
        <Storefront />
        <span className={s.s1Talk} data-lang="hi">
          <span lang="hi">{hindi.nativeName}</span>
        </span>
      </div>
      <div className={s.s1Card}>
        <p className={s.s1Head}>
          <span>
            Loading {spice.business}
            <small>Set up with the owner, in their language</small>
          </span>
          <span className={s.s1Clock}>
            <svg viewBox="0 0 36 36">
              <circle cx="18" cy="18" r="15" className={s.s1ClockTrack} />
              <circle cx="18" cy="18" r="15" className={s.s1ClockFill} pathLength="100" />
            </svg>
            ≈ 1 hr
          </span>
        </p>
        <ul className={s.s1Rows}>
          {LOADS.map((l, i) => (
            <li key={l} style={d(i)}>
              <span>{l}</span>
              <b>
                <i />
              </b>
              <svg viewBox="0 0 16 16" className={s.s1Tick}>
                <path d="M3 8.5l3 3 7-7" />
              </svg>
            </li>
          ))}
        </ul>
        <div className={s.s1Number}>
          <LogoMark className={s.s1Mark} />
          <span>
            <small>Your local BoloLine number</small>
            <b>(•••) •••-••••</b>
          </span>
          <em>Ready</em>
        </div>
      </div>
    </Scene>
  );
}

/* ---------- 2 · The missed call hops to BoloLine ---------- */

function PhoneGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className}>
      <path
        fill="currentColor"
        d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z"
      />
    </svg>
  );
}

export function SceneForward(props: SceneProps) {
  return (
    <Scene n={2} {...props}>
      <svg className={s.s2Wires} viewBox="0 0 100 110" preserveAspectRatio="none">
        <path d="M8.5 14 L8.5 24.5" className={s.s2In} />
        <path d="M81 41 C100 48 100 90 81 96" className={s.s2Hop} pathLength="100" />
        <path d="M81 41 C100 48 100 90 81 96" className={s.s2Spark} pathLength="100" />
      </svg>
      <div className={s.s2Caller}>
        <span className={s.s2Dot}>
          <PhoneGlyph />
        </span>
        <span>
          <small>Incoming</small>
          <b>A new customer</b>
        </span>
      </div>
      <div className={s.s2Yours}>
        <div className={s.s2YoursHead}>
          <span className={s.s2Bell}>
            <PhoneGlyph />
          </span>
          <span>
            <small>Your number · kept</small>
            <b>{spice.business}</b>
          </span>
        </div>
        <ol className={s.s2Rings}>
          {[1, 2, 3, 4].map((r) => (
            <li key={r} style={d(r)}>
              Ring {r}
            </li>
          ))}
        </ol>
        <p className={s.s2Stamp}>No answer</p>
        <p className={s.s2Why}>Dinner rush. Nobody can grab it.</p>
      </div>
      <p className={s.s2Rule}>
        <span>No answer</span>
        <span>Busy</span>
        <b>forwards</b>
      </p>
      <div className={s.s2Bolo}>
        <LogoMark className={s.s2Mark} />
        <span>
          <small>Conditional forwarding</small>
          <b>BoloLine picks up</b>
        </span>
        <i className={s.s2Live}>Live</i>
      </div>
    </Scene>
  );
}

/* ---------- 3 · The language switch ---------- */

const VOICE = [30, 55, 80, 45, 95, 60, 35, 70, 50, 85, 40, 25];

export function SceneAnswer(props: SceneProps) {
  return (
    <Scene n={3} {...props}>
      <div className={s.s3Top}>
        <span className={s.s3Pick}>
          <i />
          <i />
          Picked up on ring 2
        </span>
        <span className={s.s3Ai}>Says it’s an AI</span>
        <span className={s.s3Voice}>
          {VOICE.map((h, i) => (
            <i key={i} style={{ "--i": i, height: `${h}%` } as CSSProperties} />
          ))}
        </span>
      </div>
      <ul className={s.s3Board}>
        {LANGUAGES.map((l, i) => (
          <li key={l.code} data-lang={l.code} data-hit={l.code === "hi" ? "" : undefined} style={d(i)}>
            <i />
            <span lang={l.code} dir={l.dir}>
              {l.nativeName}
            </span>
          </li>
        ))}
      </ul>
      <p className={s.s3Detect} data-lang="hi">
        <i />
        Language detected <span lang="hi">{hindi.nativeName}</span> · switching to {hindi.name}
      </p>
      <div className={s.s3Chat}>
        <p className={`${s.s3Bubble} ${s.s3Agent}`} style={d(0)}>
          <small>BoloLine</small>
          {honest(greeting.text)}
        </p>
        <p className={`${s.s3Bubble} ${s.s3Caller}`} data-lang="hi" style={d(1)}>
          <small>Caller</small>
          <span lang="hi" className={s.s3Orig}>
            {callerLine.original!.text}
          </span>
          <span className={s.s3Trans}>“{callerLine.text}”</span>
        </p>
        <p className={`${s.s3Bubble} ${s.s3Agent}`} data-lang="hi" style={d(2)}>
          <small>BoloLine · in {hindi.name}</small>
          {answer.text}
        </p>
      </div>
    </Scene>
  );
}

/* ---------- 4 · The owner's texts and the monthly report ---------- */

const REPORT = [
  { label: "Calls answered", w: 92 },
  { label: "After-hours calls", w: 58 },
  { label: "Missed calls texted back", w: 34 },
  { label: "Bookings and orders taken", w: 66 },
  { label: "Top questions", w: 48 },
];

export function SceneReport(props: SceneProps) {
  return (
    <Scene n={4} {...props}>
      <div className={s.s4Phone}>
        <span className={s.s4Island} />
        <p className={s.s4Date}>Friday</p>
        <p className={s.s4Time}>7:13</p>
        <div className={s.s4Notice}>
          <LogoMark className={s.s4Icon} />
          <span>
            <small>
              BOLOLINE <em>now</em>
            </small>
            <b>{spice.notice.title}</b>
            {spice.notice.detail}
          </span>
        </div>
      </div>
      <div className={s.s4Back} data-lang="hi">
        <span className={s.s4Sms}>
          <PhoneGlyph />
        </span>
        <span>
          <small>Caller hung up early</small>
          One text back, in <span lang="hi">{hindi.nativeName}</span>
        </span>
      </div>
      <div className={s.s4Report}>
        <p className={s.s4ReportHead}>
          <span className={s.s4Cal}>
            <small>NOV</small>1
          </span>
          <span>
            <small>Monthly report</small>
            <b>{spice.business}</b>
          </span>
          <em>On the 1st</em>
        </p>
        <ul>
          {REPORT.map((r, i) => (
            <li key={r.label} style={{ ...d(i), "--w": `${r.w}%` } as CSSProperties}>
              <span>{r.label}</span>
              <b>
                <i />
              </b>
            </li>
          ))}
        </ul>
      </div>
    </Scene>
  );
}

export const SCENES = [SceneSetup, SceneForward, SceneAnswer, SceneReport];
