import Link from "next/link";
import { LANGUAGES } from "@/lib/options";
import { site } from "@/lib/site";
import { ANY_LANGUAGE, CALLS } from "./calls";
import { DemoButton } from "./DemoButton";
import { LiveCall } from "./LiveCall";
import { MissedDial } from "./MissedDial";
import { ScriptMorph } from "./ScriptMorph";

export function Mark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="ca-mark" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5eead4" />
          <stop offset="1" stopColor="#ffb547" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="30" height="30" rx="9" fill="#0c0f16" stroke="url(#ca-mark)" strokeOpacity=".7" />
      <path d="M7 16h2.5l2-5 3 10 3-13 2.6 11 1.6-3H25" fill="none" stroke="url(#ca-mark)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Nav() {
  return (
    <header className="ca-nav">
      <Link href="/" className="flex items-center gap-2.5" aria-label="BoloLine home">
        <Mark />
        <span className="text-[1.15rem] font-extrabold tracking-tight text-[#f4f1ea]">
          Bolo<span className="text-[#5eead4]">Line</span>
        </span>
      </Link>
      <nav aria-label="Concept A" className="flex items-center gap-2 sm:gap-5">
        <a href="#ca-pricing" className="hidden text-sm font-semibold text-[#b9bfcc] hover:text-white sm:inline">
          Pricing
        </a>
        <a href="#ca-languages" className="hidden text-sm font-semibold text-[#b9bfcc] hover:text-white sm:inline">
          Languages
        </a>
        <Link href="/get-started" className="ca-nav-cta">
          Get early access
        </Link>
      </nav>
    </header>
  );
}

export function Hero() {
  const first = CALLS[0];
  return (
    <section className="ca-hero" aria-labelledby="ca-h1">
      <div className="ca-hero-bg" aria-hidden="true">
        <span className="ca-grid" />
      </div>

      <div className="ca-hero-grid">
        <div className="ca-hero-a">
          <p className="ca-eyebrow">
            <span className="ca-eyebrow-dot" /> AI receptionist · Fort Bend County, TX
          </p>
          <h1 id="ca-h1" className="ca-h1">
            <span className="block">Never miss a customer again,</span>
            <span className="sr-only">in any language</span>
            <ScriptMorph phrases={ANY_LANGUAGE} className="ca-h1-morph" />
          </h1>
        </div>

        <div className="ca-hero-stage">
          <LiveCall calls={CALLS} langs={LANGUAGES.map(({ code, nativeName, dir }) => ({ code, nativeName, dir }))} />
          <p className="ca-stage-note">
            Illustrated calls from our demo scripts. The demo plays <strong>Spice Garden</strong>, a sample restaurant in
            Sugar Land.
          </p>
        </div>

        <div className="ca-hero-b">
          <p className="ca-eyebrow ca-eyebrow--m mb-4">
            <span className="ca-eyebrow-dot" /> AI receptionist · Fort Bend County, TX
          </p>
          <p className="ca-lede">
            When you can’t pick up, BoloLine answers in your caller’s language, answers questions from your own hours,
            menu and prices, takes orders and bookings, and <span className="text-[#ffcf85]">texts you every message.</span>
          </p>
          <div className="mt-7 flex flex-col items-start gap-4 sm:flex-row sm:items-center">
            <DemoButton id="demo" />
            <Link href="/get-started" className="ca-link">
              Join the waitlist
            </Link>
          </div>
        </div>
      </div>

      {/* Screen readers get the call as stable text. */}
      <div className="sr-only">
        <h2>
          A sample call to {first.business}, {first.clock}
        </h2>
        <p>The owner can’t pick up. BoloLine answers.</p>
        <ol>
          {first.beats.map((b, i) => (
            <li key={i}>
              {b.who === "agent" ? "BoloLine" : "Caller"}:{" "}
              {b.lang ? (
                <>
                  <span lang={b.lang}>{b.text}</span> ({b.translation})
                </>
              ) : (
                b.text
              )}
            </li>
          ))}
        </ol>
        <p>
          The owner gets a text: {first.notice.title}: {first.notice.detail}.
        </p>
      </div>
    </section>
  );
}

export function Day() {
  const s = site.stats[0];
  return <MissedDial statValue={s.value} statText={s.text} statSource={s.source} />;
}

export function Languages() {
  const s = site.stats[1];
  return (
    <section id="ca-languages" className="ca-langs" aria-labelledby="ca-langs-title">
      <div className="ca-wrap">
        <div className="ca-langs-head">
          <figure>
            <p className="ca-big-stat">{s.value}</p>
            <blockquote className="ca-big-stat-text">{s.text}</blockquote>
            <figcaption className="ca-stat-src">Source: {s.source}</figcaption>
          </figure>
          <div>
            <p className="ca-eyebrow">
              <span className="ca-eyebrow-dot" /> Six lines, always open
            </p>
            <h2 id="ca-langs-title" className="ca-h2">
              <em>Bolo</em> means “speak” in Hindi and Urdu. BoloLine speaks six languages.
            </h2>
          </div>
        </div>

        <ul className="ca-board">
          {LANGUAGES.map((l, i) => (
            <li key={l.code} className="ca-line" style={{ "--i": i } as React.CSSProperties}>
              <span className="ca-line-led" aria-hidden="true" />
              <span className="ca-line-ch ca-mono" aria-hidden="true">
                L{i + 1}
              </span>
              <span className="ca-line-name">
                <span lang={l.code} dir={l.dir} className="ca-line-native">
                  {l.nativeName}
                </span>
                {l.code !== "en" && <span className="ca-line-en">{l.name}</span>}
              </span>
              <span lang={l.code} dir={l.dir} className="ca-line-tag">
                {l.tagline}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Close() {
  const { setupDollars, monthlyDollars, foundingSpots } = site.pricing;
  return (
    <section id="ca-pricing" className="ca-close" aria-labelledby="ca-close-title">
      <div className="ca-wrap">
        <p className="ca-eyebrow justify-center">
          <span className="ca-eyebrow-dot" /> 9:47 PM, Sugar Land
        </p>
        <h2 id="ca-close-title" className="ca-close-title">
          Your phone is ringing.
          <br />
          <em>Let BoloLine get it.</em>
        </h2>
        <div className="mt-9 flex justify-center">
          <DemoButton />
        </div>

        <div className="ca-price">
          <div className="ca-price-row">
            <p className="ca-price-num">
              ${setupDollars}
              <span> setup</span>
            </p>
            <span className="ca-price-plus" aria-hidden="true">
              +
            </span>
            <p className="ca-price-num">
              ${monthlyDollars}
              <span>/month</span>
            </p>
          </div>
          <p className="ca-price-note">
            Founding rate for the first {foundingSpots === 5 ? "five" : foundingSpots} businesses. Month-to-month, cancel anytime.
          </p>
          <Link href="/get-started" className="ca-link mt-5 inline-block">
            Claim a founding spot
          </Link>
        </div>
      </div>
    </section>
  );
}

export function Foot() {
  return (
    <footer className="ca-foot">
      <div className="ca-wrap flex flex-col items-center gap-3 text-center sm:flex-row sm:justify-between sm:text-left">
        <span className="flex items-center gap-2">
          <Mark className="h-6 w-6" />
          <span className="font-bold text-[#f4f1ea]">BoloLine</span>
        </span>
        <span>{site.cities.join(" · ")}</span>
        <span>Concept A preview</span>
      </div>
    </footer>
  );
}
