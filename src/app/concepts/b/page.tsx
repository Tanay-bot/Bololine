import Link from "next/link";
import { DemoCall } from "@/concepts/b/DemoCall";
import { AnsweredCounter, CallFeed } from "@/concepts/b/Hud";
import { LightsOut } from "@/concepts/b/LightsOut";
import { LANG_COLOR } from "@/concepts/b/map-data";
import { NightMap } from "@/concepts/b/NightMap";
import { OwnerPhone } from "@/concepts/b/OwnerPhone";
import { Storefront } from "@/concepts/b/Storefront";
import { Story } from "@/concepts/b/Story";
import { BrandMark } from "@/concepts/b/BrandMark";
import { INDUSTRIES } from "@/lib/industries";
import { LANGUAGES } from "@/lib/options";
import { site } from "@/lib/site";

export default function ConceptB() {
  const sample = INDUSTRIES.find((i) => i.slug === "restaurants")!.sample;
  const [, ask, reply, order] = sample.lines;
  const [missed, census] = [site.stats.find((s) => s.value === "78%")!, site.stats.find((s) => s.value === "41.3%")!];
  const { setupDollars, monthlyDollars, foundingSpots } = site.pricing;

  return (
    <>
      <a href="#cb-main" className="cb-skip">
        Skip to content
      </a>
      <header className="cb-nav">
        <Link href="/concepts/b" className="cb-brand" aria-label="BoloLine, concept B home">
          <BrandMark />
          <span>
            Bolo<span className="cb-brand-accent">Line</span>
          </span>
        </Link>
        <nav aria-label="Concept B" className="cb-nav-links">
          <a href="#cb-langs" className="cb-nav-link">
            Languages
          </a>
          <a href="#cb-price" className="cb-nav-link">
            Pricing
          </a>
          <a href="#cb-final" className="cb-nav-pill">
            <span className="cb-live-dot" aria-hidden="true" />
            Try the demo
          </a>
        </nav>
      </header>

      <main id="cb-main">
        <Story>
          {/* ── Hero: the county at night ─────────────────────────── */}
          <div className="cb-heroblock">
            <NightMap />
            <div className="cb-scrim" aria-hidden="true" />

            <div className="cb-reticle" aria-hidden="true">
              <span className="cb-reticle-box" />
              <span className="cb-reticle-pin">
                <svg viewBox="0 0 24 24">
                  <path d="M4 12h16a8 8 0 0 1-16 0z M9 3.5c-1.2 1.4 1.2 2.6 0 4.5 M15 3.5c-1.2 1.4 1.2 2.6 0 4.5" />
                </svg>
              </span>
              <span className="cb-reticle-label">
                <b>Spice Garden</b>
                <span>Sugar Land, TX · 29.6°N 95.6°W</span>
              </span>
            </div>

            <div className="cb-hero">
              <div className="cb-hero-top">
                <p className="cb-eyebrow">
                  <span className="cb-live-dot" aria-hidden="true" />
                  AI receptionist · Fort Bend County, TX
                </p>
                <h1 className="cb-h1">
                  Never miss a customer again, <span className="cb-h1-accent">in any language</span>
                </h1>
                <p className="cb-lede">
                  When you can’t pick up, BoloLine answers in your caller’s language, takes orders and bookings, and
                  texts you every message.
                </p>
                <p className="cb-hint cb-hint-m" aria-hidden="true">
                  Tap the map to place a call
                </p>
              </div>

              <div className="cb-hero-bottom">
                <p className="cb-hint cb-hint-d" aria-hidden="true">
                  <span className="cb-hint-touch">Tap</span>
                  <span className="cb-hint-mouse">Click</span> the map to place a call
                  <span className="cb-hint-scroll"> · scroll to follow one</span>
                </p>
                <aside className="cb-census" aria-label="Fort Bend County languages">
                  <div className="cb-census-row">
                    <svg viewBox="0 0 44 44" className="cb-gauge" aria-hidden="true">
                      <circle cx="22" cy="22" r="18" className="cb-gauge-track" />
                      <circle cx="22" cy="22" r="18" className="cb-gauge-fill" pathLength="100" strokeDasharray="41.3 100" />
                    </svg>
                    <p>
                      <span className="cb-census-num">{census.value}</span>
                      <span className="cb-census-text">
                        of Fort Bend residents speak a language other than English at home
                      </span>
                    </p>
                  </div>
                  <p className="cb-src">{census.source}</p>
                  <ul className="cb-legend" aria-label="Call trail colours">
                    {LANGUAGES.map((l) => (
                      <li key={l.code} style={{ "--lc": LANG_COLOR[l.code] } as React.CSSProperties}>
                        <span lang={l.code} dir={l.dir}>
                          {l.nativeName}
                        </span>
                      </li>
                    ))}
                  </ul>
                </aside>

                <div className="cb-live">
                  <p className="cb-live-head">
                    <span className="cb-live-dot" aria-hidden="true" />
                    Calls answered <span className="cb-live-note-long">on this map</span>
                  </p>
                  <AnsweredCounter />
                  <p className="cb-live-note">
                    Simulated<span className="cb-live-note-long"> for illustration, not live data</span>
                  </p>
                  <CallFeed />
                </div>

                <div className="cb-ctas">
                  <DemoCall />
                  <Link href="/get-started" className="cb-ghost">
                    Join the waitlist <span aria-hidden="true">→</span>
                  </Link>
                </div>
                <p className="cb-note">
                  The demo plays <strong>Spice Garden</strong>, a sample restaurant in Sugar Land.
                </p>
              </div>
            </div>

            <div className="cb-zoomcap" aria-hidden="true">
              <span>Sugar Land · Friday · 7:12 PM</span>
              <b>Let’s follow one call.</b>
            </div>
          </div>

          {/* ── Zoom in: one call at Spice Garden ─────────────────── */}
          <div className="cb-sceneblock">
            <div className="cb-scene-art">
              <Storefront />
            </div>
            <div className="cb-captions">
              <h2 className="cb-scene-title">One Friday night at Spice Garden</h2>
              <ol className="cb-caplist">
                <li data-s="2">
                  <span className="cb-cap-kicker">7:12 PM · dinner rush</span>
                  Every hand is in the kitchen. Nobody can get to the phone.
                </li>
                <li data-s="3">
                  <span className="cb-cap-kicker">Within two rings</span>
                  BoloLine picks up, in Hindi.
                </li>
                <li data-s="4">
                  <span className="cb-cap-kicker">Same call</span>
                  It answers from the real menu and takes the order.
                </li>
                <li data-s="5">
                  <span className="cb-cap-kicker">7:13 PM</span>
                  Then it texts the owner.
                </li>
              </ol>
            </div>
            <div className="cb-bubbles">
              <div className="cb-bubble cb-bubble-caller" data-from="3">
                <span className="cb-bubble-who">Caller</span>
                <p lang={ask.original!.lang} className="cb-bubble-native">
                  {ask.original!.text}
                </p>
                <p className="cb-bubble-tr">“{ask.text}”</p>
              </div>
              <div className="cb-bubble cb-bubble-agent" data-from="3">
                <span className="cb-bubble-who">BoloLine · replying in Hindi, shown in English</span>
                <p>{reply.text}</p>
              </div>
              <div className="cb-bubble cb-bubble-caller" data-from="4">
                <span className="cb-bubble-who">Caller · in Hindi, shown in English</span>
                <p>{order.text}</p>
              </div>
            </div>
            <OwnerPhone />
          </div>
        </Story>

        {/* ── 78% ─────────────────────────────────────────────────── */}
        <section className="cb-sec cb-78" aria-labelledby="cb-78-title">
          <LightsOut>
            <div className="cb-78-copy">
              <p className="cb-kicker">Why every ring matters</p>
              <h2 id="cb-78-title" className="cb-78-title">
                <span className="cb-78-num">{missed.value}</span>
                <span className="cb-78-text">{missed.text}</span>
              </h2>
              <p className="cb-src">Source: {missed.source}</p>
            </div>
            <div className="cb-78-caps">
              <p className="cb-78-cap cb-78-cap-a">
                Picture 100 customers. 78 of them have walked away from a business over a call nobody answered.
              </p>
              <p className="cb-78-cap cb-78-cap-b">
                BoloLine answers the calls you can’t, in the caller’s language, so they don’t walk.
              </p>
            </div>
          </LightsOut>
        </section>

        {/* ── 41.3% and the six languages ─────────────────────────── */}
        <section id="cb-langs" className="cb-sec cb-langs" aria-labelledby="cb-langs-title">
          <div className="cb-langs-head">
            <p className="cb-kicker">Six channels, one line</p>
            <h2 id="cb-langs-title" className="cb-langs-title">
              <span className="cb-langs-num">{census.value}</span> {census.text}
            </h2>
            <p className="cb-src">Source: {census.source}</p>
            <p className="cb-langs-lede">
              BoloLine answers in English, Hindi, Urdu, Spanish, Vietnamese and Mandarin. When the caller switches
              languages, it switches too.
            </p>
          </div>
          <ul className="cb-channels">
            {LANGUAGES.map((l, i) => (
              <li key={l.code} className="cb-channel" style={{ "--lc": LANG_COLOR[l.code], "--i": i } as React.CSSProperties}>
                <span className="cb-channel-freq" aria-hidden="true">
                  CH {String(i + 1).padStart(2, "0")}
                </span>
                <span className="cb-channel-wave" aria-hidden="true">
                  {Array.from({ length: 14 }, (_, k) => (
                    <i key={k} style={{ "--k": k } as React.CSSProperties} />
                  ))}
                </span>
                <span className="cb-channel-name">
                  {l.name}
                  {l.code !== "en" && (
                    <>
                      {" · "}
                      <span lang={l.code} dir={l.dir}>
                        {l.nativeName}
                      </span>
                    </>
                  )}
                </span>
                <span className="cb-channel-line" lang={l.code} dir={l.dir}>
                  {l.tagline}
                </span>
              </li>
            ))}
          </ul>
        </section>

        {/* ── Call + pricing ──────────────────────────────────────── */}
        <section id="cb-final" className="cb-sec cb-final" aria-labelledby="cb-final-title">
          <div className="cb-final-glow" aria-hidden="true" />
          <h2 id="cb-final-title" className="cb-final-title">
            Hear it for yourself.
          </h2>
          <p className="cb-final-lede">
            Call Spice Garden, our sample restaurant in Sugar Land, and talk to it in any of six languages.
          </p>
          <DemoCall size="xl" />

          <div id="cb-price" className="cb-price">
            <p className="cb-kicker">Founding rate</p>
            <p className="cb-price-big">
              ${setupDollars} <span>setup</span> <em>+</em> ${monthlyDollars}
              <span>/month</span>
            </p>
            <ul className="cb-price-list">
              <li>For our first {foundingSpots === 5 ? "five" : foundingSpots} businesses</li>
              <li>Done for you: we set it up</li>
              <li>Month-to-month, cancel anytime</li>
            </ul>
            <Link href="/get-started" className="cb-price-cta">
              Claim a founding spot <span aria-hidden="true">→</span>
            </Link>
          </div>
          <p className="cb-cities">
            Made for {site.cities.slice(0, -1).join(", ")} and {site.cities.at(-1)}.
          </p>
        </section>
      </main>

      <footer className="cb-foot">
        <p>
          <b>BoloLine</b> · Concept B, “Fort Bend at Night” (design prototype). The map is a stylized illustration, not
          to scale, and the calls on it are simulated.
        </p>
      </footer>
    </>
  );
}
