import type { CSSProperties } from "react";
import Link from "next/link";
import { site } from "@/lib/site";
import { DemoTicket } from "./DemoTicket";
import { MotionToggle } from "./MotionToggle";
import { SPEAK } from "./words";

// Opening beat: "bolo" means "speak". A slot-machine of six poster panels
// rolls "speak" through six scripts while the headline holds still.
export function Hero() {
  // Panels 7 and 8 repeat 1 and 2 so the loop (and its overshoot) is seamless.
  const panels = [...SPEAK, SPEAK[0], SPEAK[1]];

  return (
    <section className="kc-hero" aria-labelledby="kc-h1">
      <header className="kc-top">
        <Link href="/" className="kc-logo" aria-label="BoloLine home">
          Bolo<span>Line</span>
        </Link>
        <p className="kc-top-meta">
          AI receptionist<span className="kc-hide-sm"> · {site.area}</span>
        </p>
        <MotionToggle />
      </header>

      <div className="kc-hero-grid">
        <div className="kc-roll" aria-hidden="true">
          <div className="kc-roll-track">
            {panels.map((w, i) => (
              <div
                key={i}
                className={`kc-panel kc-panel--${w.script} kc-pw-${w.lang}`}
                style={{ "--bg": w.bg, "--fg": w.fg, "--ac": w.accent, "--k": i } as CSSProperties}
              >
                <span className="kc-panel-n">
                  {String((i % 6) + 1).padStart(2, "0")}
                  <em>/06</em>
                </span>
                <span className="kc-panel-lang">
                  {w.language}
                  <span lang={w.lang} dir={w.dir}>
                    {w.native}
                  </span>
                </span>
                <span className="kc-panel-ghost">{String((i % 6) + 1).padStart(2, "0")}</span>
                <span className="kc-panel-word" lang={w.lang} dir={w.dir}>
                  {w.word}
                </span>
                <span className="kc-panel-mean">= “speak”</span>
              </div>
            ))}
          </div>
          <div className="kc-roll-ticks">
            {SPEAK.map((w) => (
              <i key={w.lang} />
            ))}
          </div>
        </div>
        <p className="kc-sr">
          “Speak” in six languages:{" "}
          {SPEAK.map((w, i) => (
            <span key={w.lang}>
              <span lang={w.lang} dir={w.dir}>
                {w.word}
              </span>{" "}
              ({w.language}){i < SPEAK.length - 1 ? ", " : "."}
            </span>
          ))}
        </p>

        <div className="kc-hero-copy">
          <p className="kc-dict">
            <b>bo·lo</b>
            <span className="kc-dict-scripts">
              <span lang="hi">बोलो</span>
              <span lang="ur" dir="rtl">
                بولو
              </span>
            </span>
            <i>Hindi &amp; Urdu for “speak.”</i>
          </p>
          <h1 id="kc-h1" className="kc-h1">
            <span className="kc-h1-a">Never miss a</span> <span className="kc-h1-b">customer again,</span>{" "}
            <span className="kc-h1-c">
              in <mark>any</mark> language.
            </span>
          </h1>
          <DemoTicket />
          <p className="kc-lede">
            When you can’t pick up, BoloLine answers in your caller’s language, answers from your hours, menu and prices,
            takes orders and bookings, and texts you every message.
          </p>
          <p className="kc-fine">
            The demo plays <b>Spice Garden</b>, a sample restaurant in Sugar Land.
          </p>
        </div>
      </div>

      <div className="kc-ticker" aria-hidden="true">
        <div className="kc-ticker-track">
          {[0, 1].map((k) => (
            <div key={k} className="kc-ticker-set">
              {[...SPEAK, ...SPEAK].map((w, i) => (
                <span key={i} className="kc-ticker-item">
                  <span lang={w.lang} dir={w.dir}>
                    {w.word}
                  </span>
                  <em>{w.language}</em>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
