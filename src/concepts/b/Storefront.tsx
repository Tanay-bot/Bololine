import { rng } from "./map-data";

// Spice Garden at night: an illustrated strip-mall storefront in Sugar Land.
// Pure SVG, decorative (the story captions carry the meaning). Its states
// (phone ringing, answered) are driven by the stage's data-step in CSS.

const r = rng(42);
const STARS = Array.from({ length: 46 }, () => ({ x: r() * 800, y: r() * 230, s: 0.4 + r() * 1.1, o: 0.25 + r() * 0.6 }));
const WINDOWS_L = Array.from({ length: 6 }, (_, i) => i);

export function Storefront() {
  return (
    <svg className="cb-shop" viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="sg-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#04061a" />
          <stop offset="0.55" stopColor="#0f0b2c" />
          <stop offset="0.8" stopColor="#2a1138" />
          <stop offset="1" stopColor="#3d1534" />
        </linearGradient>
        <linearGradient id="sg-room" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffd59a" />
          <stop offset="0.6" stopColor="#ff9f4a" />
          <stop offset="1" stopColor="#d9572a" />
        </linearGradient>
        <linearGradient id="sg-street" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#120c22" />
          <stop offset="1" stopColor="#040309" />
        </linearGradient>
        <linearGradient id="sg-cone" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffdca8" stopOpacity="0.32" />
          <stop offset="1" stopColor="#ffdca8" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="sg-fade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.7" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="sg-spill" cx="0.5" cy="0" r="0.8">
          <stop offset="0" stopColor="#ff9a4a" stopOpacity="0.45" />
          <stop offset="1" stopColor="#ff9a4a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="sg-moon" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0.55" stopColor="#ffe9c4" stopOpacity="0.25" />
          <stop offset="1" stopColor="#ffe9c4" stopOpacity="0" />
        </radialGradient>
        <filter id="sg-glow" x="-30%" y="-80%" width="160%" height="260%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="5" result="b1" />
          <feGaussianBlur in="SourceGraphic" stdDeviation="14" result="b2" />
          <feMerge>
            <feMergeNode in="b2" />
            <feMergeNode in="b1" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id="sg-blur" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
        <mask id="sg-refl-mask">
          <rect x="0" y="494" width="800" height="106" fill="url(#sg-fade)" />
        </mask>
        <pattern id="sg-stripes" width="28" height="40" patternUnits="userSpaceOnUse">
          <rect width="14" height="40" fill="#b8321c" />
          <rect x="14" width="14" height="40" fill="#f1a32a" />
        </pattern>
        <g id="sg-sign">
          <text x="408" y="303" textAnchor="middle" className="cb-neon-text">
            Spice Garden
          </text>
          {/* a neon leaf */}
          <path d="M268 292c10-22 34-26 40-24-2 14-14 32-40 24zm0 0c10-8 20-14 34-22" className="cb-neon-leaf" />
        </g>
      </defs>

      {/* Sky */}
      <rect width="800" height="600" fill="url(#sg-sky)" />
      {STARS.map((s, i) => (
        <circle key={i} cx={s.x.toFixed(1)} cy={s.y.toFixed(1)} r={s.s.toFixed(2)} fill="#fff" opacity={s.o.toFixed(2)} />
      ))}
      <circle cx="640" cy="92" r="60" fill="url(#sg-moon)" />
      <path d="M640 66a26 26 0 1 0 21 41 22 22 0 1 1-21-41z" fill="#ffe8c2" />

      {/* The incoming call, arriving from the map above */}
      <path className="cb-callpath" d="M600 -10C560 160 360 200 304 404" pathLength="100" />
      <path className="cb-callpath cb-callpath-core" d="M600 -10C560 160 360 200 304 404" pathLength="100" />

      {/* Far skyline: rooftops and trees across the parking lot */}
      <path
        d="M0 390 L0 340 30 340 30 326 70 326 70 344 110 344 120 318 150 318 160 344 210 344 210 330 260 330 270 300 300 300 300 334 360 334 380 312 420 312 430 336 500 336 500 318 560 318 570 340 640 340 650 322 700 322 700 344 760 344 770 330 800 330 800 390Z"
        fill="#0a0920"
      />
      {/* Palm tree */}
      <g fill="#07061a">
        <path d="M697 470c-2-70 2-150 14-226l6 1c-10 76-12 152-10 225z" />
        <path d="M714 246c-30-18-62-14-84 4 22-6 50-6 80 2zM714 246c-8-30-36-46-62-48 20 10 40 26 56 50zM716 246c10-30 38-44 66-42-24 8-46 22-62 44zM716 248c30-12 60-2 78 18-22-10-48-14-76-14zM714 248c-20 14-30 40-28 64 6-24 18-44 32-60z" />
      </g>

      {/* Strip mall */}
      <rect x="40" y="244" width="720" height="228" fill="#1a1330" />
      <rect x="32" y="232" width="736" height="20" fill="#251b40" />
      <rect x="32" y="232" width="736" height="2" fill="#4a3a74" />
      <rect x="244" y="252" width="12" height="220" fill="#221a3c" />
      <rect x="546" y="252" width="12" height="220" fill="#221a3c" />

      {/* Left neighbour: closed for the night */}
      <rect x="60" y="270" width="170" height="40" fill="#120d24" />
      <rect x="66" y="276" width="158" height="28" fill="none" stroke="#5b2a52" strokeOpacity="0.5" strokeWidth="2" rx="6" />
      <rect x="62" y="330" width="166" height="132" fill="#0c1330" />
      {WINDOWS_L.map((i) => (
        <rect key={i} x={68 + i * 27} y="336" width="22" height="120" fill="#101a40" />
      ))}
      <rect x="62" y="330" width="166" height="132" fill="none" stroke="#2c2450" strokeWidth="4" />

      {/* Right neighbour: blinds down */}
      <rect x="572" y="270" width="170" height="40" fill="#120d24" />
      <rect x="574" y="330" width="166" height="132" fill="#0d1028" />
      {Array.from({ length: 11 }, (_, i) => (
        <rect key={i} x="578" y={336 + i * 11} width="158" height="5" fill="#161a3a" />
      ))}
      <rect x="574" y="330" width="166" height="132" fill="none" stroke="#2c2450" strokeWidth="4" />

      {/* Spice Garden */}
      <rect x="256" y="258" width="290" height="58" fill="#0f0a20" />
      <g className="cb-neon">
        <use href="#sg-sign" filter="url(#sg-glow)" />
      </g>

      {/* Light spilling onto the sidewalk */}
      <rect x="240" y="440" width="320" height="70" fill="url(#sg-spill)" />

      {/* Shop window */}
      <rect x="268" y="348" width="236" height="114" fill="url(#sg-room)" />
      {/* inside: menu board, lamps, cooks, steam */}
      <rect x="282" y="360" width="86" height="30" rx="3" fill="#2b120c" opacity="0.85" />
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x="290" y={366 + i * 6} width={40 + ((i * 17) % 28)} height="2.4" rx="1" fill="#ffd9a6" opacity="0.8" />
      ))}
      <g stroke="#5a2412" strokeWidth="1.5">
        <line x1="330" y1="348" x2="330" y2="358" />
        <line x1="400" y1="348" x2="400" y2="360" />
        <line x1="466" y1="348" x2="466" y2="356" />
      </g>
      <g fill="#fff4d6">
        <circle cx="330" cy="361" r="4" />
        <circle cx="400" cy="363" r="4" />
        <circle cx="466" cy="359" r="4" />
      </g>
      {/* cooks at the pass */}
      <g fill="#6a2a16" opacity="0.9">
        <circle cx="414" cy="388" r="9" />
        <path d="M398 426c0-18 6-26 16-26s16 8 16 26z" />
        <circle cx="462" cy="392" r="8.5" />
        <path d="M447 428c0-17 6-25 15-25s15 8 15 25z" />
        <rect x="404" y="378" width="20" height="5" rx="2" fill="#fff1dc" />
      </g>
      <path d="M432 410h26" stroke="#3a160c" strokeWidth="3" strokeLinecap="round" />
      <path className="cb-flame" d="M440 408c-4-8 2-12 2-18 4 6 8 8 6 14 3-2 4-6 4-8 4 6 2 12-2 13z" fill="#ffe27a" />
      <g className="cb-steam" fill="none" stroke="#fff3df" strokeWidth="2" strokeLinecap="round" opacity="0.55">
        <path d="M486 404c-4-6 4-10 0-16" />
        <path d="M494 402c-4-6 4-10 0-16" />
      </g>
      {/* counter */}
      <rect x="268" y="428" width="236" height="34" fill="#3a1a10" />
      <rect x="268" y="428" width="236" height="3" fill="#ffcf96" opacity="0.6" />
      {/* the phone on the counter */}
      <g className="cb-shop-phone">
        <g className="cb-shop-rings" fill="none" strokeWidth="2" strokeLinecap="round">
          <path d="M282 404a14 14 0 0 1 0-16" />
          <path d="M276 409a22 22 0 0 1 0-26" />
          <path d="M318 404a14 14 0 0 0 0-16" />
          <path d="M324 409a22 22 0 0 0 0-26" />
        </g>
        <rect x="286" y="412" width="28" height="16" rx="4" className="cb-shop-phone-body" />
        <path d="M284 412c0-9 32-9 32 0l-6 2c0-4-20-4-20 0z" className="cb-shop-phone-body" />
        <circle cx="300" cy="420" r="3" className="cb-shop-phone-led" />
      </g>
      {/* window frame and glass decal */}
      <g fill="none" stroke="#2a1f48" strokeWidth="6">
        <rect x="268" y="348" width="236" height="114" />
        <line x1="386" y1="348" x2="386" y2="428" />
      </g>
      <text x="327" y="453" textAnchor="middle" className="cb-decal">
        PICKUP · CATERING
      </text>
      {/* Awning */}
      <path d="M258 318h288l10 28H248z" fill="url(#sg-stripes)" />
      <path
        d="M248 346q9 10 18 0t18 0 18 0 18 0 18 0 18 0 18 0 18 0 18 0 18 0 18 0 18 0 18 0 18 0 18 0 18 0 18 0z"
        fill="#8f2414"
      />
      <rect x="258" y="318" width="288" height="3" fill="#ffd28a" opacity="0.35" />
      {/* Door with OPEN sign */}
      <rect x="510" y="352" width="32" height="118" fill="#2a120e" />
      <rect x="514" y="356" width="24" height="76" fill="#ff9a52" opacity="0.55" />
      <g className="cb-open">
        <rect x="512" y="376" width="28" height="13" rx="3" fill="none" stroke="#5fd8ff" strokeWidth="1.5" filter="url(#sg-glow)" />
        <text x="526" y="386" textAnchor="middle" className="cb-open-text">
          OPEN
        </text>
      </g>

      {/* Street lamp */}
      <path d="M150 474V196h4v278z" fill="#0a0818" />
      <path d="M152 198q2-12 46-12v4q-40 0-42 8z" fill="#0a0818" />
      <path d="M186 192h22l-3 8h-16z" fill="#1a1530" />
      <circle cx="197" cy="201" r="5" fill="#fff1d4" filter="url(#sg-glow)" />
      <path d="M190 202h14l70 290H120z" fill="url(#sg-cone)" />

      {/* Sidewalk and street */}
      <rect x="0" y="470" width="800" height="24" fill="#1a1430" />
      <rect x="0" y="470" width="800" height="2" fill="#3b2f62" />
      <rect x="0" y="492" width="800" height="4" fill="#0b0818" />
      <rect x="0" y="494" width="800" height="106" fill="url(#sg-street)" />

      {/* Wet-street reflection of the sign and window */}
      <g mask="url(#sg-refl-mask)" opacity="0.5">
        <g transform="translate(0 738) scale(1 -0.5)" filter="url(#sg-blur)">
          <rect x="268" y="400" width="236" height="62" fill="#ff9f4a" opacity="0.6" />
          <use href="#sg-sign" className="cb-neon-refl" />
          <circle cx="197" cy="440" r="10" fill="#fff1d4" />
        </g>
      </g>
      {/* Parked car */}
      <g>
        <path d="M566 548c2-18 12-26 30-28l26-18h62l24 18c14 2 22 10 22 28z" fill="#090716" />
        <path d="M630 506h50l16 14h-80z" fill="#1c1838" />
        <circle cx="606" cy="550" r="12" fill="#04030a" />
        <circle cx="690" cy="550" r="12" fill="#04030a" />
        <rect x="722" y="528" width="10" height="6" rx="2" fill="#ff3b3b" filter="url(#sg-glow)" />
      </g>
      <rect x="0" y="560" width="800" height="2" fill="#f2a516" opacity="0.08" />
    </svg>
  );
}
