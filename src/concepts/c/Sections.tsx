import type { CSSProperties } from "react";
import Link from "next/link";
import { INDUSTRIES } from "@/lib/industries";
import { LANGUAGES } from "@/lib/options";
import { site } from "@/lib/site";
import { DemoTicket } from "./DemoTicket";
import { SPEAK } from "./words";

const WALL_COLORS = [
  { bg: "var(--mari)", fg: "var(--ink)" },
  { bg: "var(--rani)", fg: "var(--paper)" },
  { bg: "var(--paper)", fg: "var(--ink)" },
  { bg: "var(--cobalt)", fg: "var(--paper)" },
  { bg: "var(--chili)", fg: "var(--ink)" },
];

// Six scripts, one sentence. The English line is the heading; the other five
// slam in from alternating sides as they scroll into view.
export function LanguageWall() {
  const [en, ...rest] = LANGUAGES;
  return (
    <section className="kc-wall" aria-labelledby="kc-wall-h">
      <div className="kc-wall-head">
        <p className="kc-label">
          <span>§04</span>Six languages
        </p>
        <h2 id="kc-wall-h" className="kc-wall-title">
          {en.tagline}
        </h2>
      </div>
      <ol className="kc-wall-list">
        {rest.map((l, i) => (
          <li
            key={l.code}
            className={`kc-wall-row ${i % 2 ? "kc-from-r" : "kc-from-l"}`}
            style={{ "--bg": WALL_COLORS[i].bg, "--fg": WALL_COLORS[i].fg } as CSSProperties}
          >
            <p className="kc-wall-tag">
              <span>{String(i + 2).padStart(2, "0")}</span>
              {l.name}
              <span lang={l.code} dir={l.dir}>
                {l.nativeName}
              </span>
            </p>
            <p className={`kc-wall-line kc-script-${l.code}`} lang={l.code} dir={l.dir}>
              {l.tagline}
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}

type Row = { items: string[]; kind: string; dur: number; rev?: boolean; lang?: boolean };

// Real questions callers ask, moving in rows at different speeds.
export function QuestionWall() {
  const q = (slug: string) => INDUSTRIES.find((i) => i.slug === slug)?.questions ?? [];
  const rows: Row[] = [
    { items: q("restaurants"), kind: "a", dur: 46 },
    { items: LANGUAGES.map((l) => l.tagline), kind: "lang", dur: 64, rev: true, lang: true },
    { items: q("salons"), kind: "b", dur: 54 },
    { items: q("auto-shops"), kind: "c", dur: 40, rev: true },
    { items: SPEAK.map((s) => s.word), kind: "speak", dur: 30, lang: true },
    { items: q("tutoring"), kind: "d", dur: 50, rev: true },
  ];
  const all = INDUSTRIES.flatMap((i) => i.questions);

  const renderItems = (row: Row) =>
    row.items.map((t, i) => {
      const l = row.lang ? (row.kind === "speak" ? SPEAK[i] : LANGUAGES[i]) : null;
      return (
        <span key={i} className="kc-mq-item">
          {l ? (
            <span lang={"lang" in l ? l.lang : l.code} dir={l.dir} className={`kc-script-${"lang" in l ? l.lang : l.code}`}>
              {t}
            </span>
          ) : (
            t
          )}
          <span className="kc-mq-sep">✱</span>
        </span>
      );
    });

  return (
    <section className="kc-mqs" aria-labelledby="kc-mq-h" data-kc-skew="">
      <div className="kc-mqs-head">
        <p className="kc-label">
          <span>§05</span>What callers ask
        </p>
        <h2 id="kc-mq-h" className="kc-mqs-title">
          Same questions. <em>All day.</em> Six languages.
        </h2>
      </div>
      <ul className="kc-sr">
        {all.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
      <div className="kc-mq-tilt" aria-hidden="true">
        {rows.map((row, r) => (
          <div key={r} className={`kc-mq kc-mq--${row.kind}`}>
            <div
              className={`kc-mq-track${row.rev ? " kc-mq-rev" : ""}`}
              style={{ "--dur": `${row.dur}s` } as CSSProperties}
            >
              <div className="kc-mq-set">{renderItems(row)}</div>
              <div className="kc-mq-set">{renderItems(row)}</div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

const DOES = [
  { word: "Answers", line: "Your hours, menu and prices, in the caller’s language. Never guessed." },
  { word: "Takes orders", line: "Pickup order requests. You confirm by text. No payment on the phone." },
  { word: "Books", line: "Booking and appointment requests with the day, time, name and number." },
  { word: "Texts you", line: "Every message, with the caller’s name, number, language and reason." },
];

// Each verb breathes: thin and narrow at the edges of the screen, black and
// wide as it crosses the middle (the variable font's width + weight axes).
export function Does() {
  return (
    <section className="kc-does" aria-labelledby="kc-does-h">
      <p className="kc-label">
        <span>§06</span>What it does
      </p>
      <h2 id="kc-does-h" className="kc-sr">
        What BoloLine does when you can’t pick up
      </h2>
      <ul className="kc-does-list">
        {DOES.map((d, i) => (
          <li key={d.word} className="kc-does-item">
            <span className="kc-does-n" aria-hidden="true">
              0{i + 1}
            </span>
            <strong className="kc-does-word">{d.word}</strong>
            <span className="kc-does-line">{d.line}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

// The demo call to Spice Garden, set as a typographic poster.
export function CallPoster() {
  const sample = INDUSTRIES[0].sample;
  const lines = sample.lines.slice(1);
  return (
    <section className="kc-call" aria-labelledby="kc-call-h">
      <div className="kc-call-head">
        <p className="kc-label">
          <span>§07</span>Then BoloLine picks up
        </p>
        <h2 id="kc-call-h" className="kc-call-title">
          A call to <span>Spice Garden</span>, Sugar Land.
        </h2>
        <p className="kc-call-note">Example call to our demo restaurant, in {sample.language}.</p>
      </div>
      <ol className="kc-call-lines">
        {lines.map((l, i) => (
          <li key={i} className={`kc-call-line kc-call-line--${l.who}`}>
            <span className="kc-call-who">{l.who === "agent" ? "BoloLine" : "Caller"}</span>
            {l.original ? (
              <>
                <span className="kc-call-orig" lang={l.original.lang}>
                  {l.original.text}
                </span>
                <span className="kc-call-tr">“{l.text}”</span>
              </>
            ) : (
              <span className="kc-call-text">{l.text}</span>
            )}
          </li>
        ))}
      </ol>
      <div className="kc-sms">
        <p className="kc-sms-tag">Then, on the owner’s phone</p>
        <p className="kc-sms-body">{sample.afterCall}</p>
      </div>
    </section>
  );
}

export function Finale() {
  const { setupDollars, monthlyDollars, foundingSpots } = site.pricing;
  return (
    <section className="kc-fin" aria-labelledby="kc-fin-h">
      <p className="kc-label">
        <span>§08</span>Price
      </p>
      <h2 id="kc-fin-h" className="kc-sr">
        Pricing: ${setupDollars} setup plus ${monthlyDollars} a month
      </h2>
      <div className="kc-price" aria-hidden="true">
        <span className="kc-price-cur">$</span>
        <span className="kc-price-num">{monthlyDollars}</span>
        <span className="kc-price-per">
          a<br />
          month
        </span>
      </div>
      <div className="kc-price-row">
        <p className="kc-price-setup">
          <b>+ ${setupDollars}</b> setup
        </p>
        <p className="kc-price-terms">
          Founding rate for the first <b>{foundingSpots}</b> businesses. Month-to-month, cancel anytime.
        </p>
      </div>

      <div className="kc-end">
        <p className="kc-end-word" aria-hidden="true">
          <span lang="hi">बोलो</span>
          <span>Bolo.</span>
        </p>
        <p className="kc-end-line">Your phone rings. BoloLine picks up, in your customer’s language.</p>
        <div className="kc-end-ctas">
          <DemoTicket tone="chili" />
          <Link href="/get-started" className="kc-end-link">
            Join the waitlist <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>

      <footer className="kc-foot">
        <p>
          <b>BoloLine</b> · {site.cities.join(" · ")} · {site.area}
        </p>
        <p>Concept C prototype: Kinetic Type</p>
      </footer>
    </section>
  );
}
