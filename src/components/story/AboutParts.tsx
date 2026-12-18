import type { CSSProperties } from "react";
import { LANGUAGES } from "@/lib/options";
import { site } from "@/lib/site";
import { Badge } from "@/components/ui/Badge";
import { DEMO_CALLS } from "@/components/ui/call-script";
import { LanguageChip } from "@/components/ui/LanguageChip";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import a from "./about.module.css";

const [missedStat, languageStat] = site.stats;

/** "We speak your customers' language" in all six, each in its colour; a light runs down the lines. */
export function LanguageChorus() {
  return (
    <figure className={a.chorus}>
      <ul aria-label="“We speak your customers’ language,” in six languages">
        {LANGUAGES.map((l, i) => (
          <li key={l.code} data-lang={l.code} style={{ "--i": i } as CSSProperties}>
            <span lang={l.code} dir={l.dir}>
              {l.tagline}
            </span>
            <small>{l.name}</small>
          </li>
        ))}
      </ul>
    </figure>
  );
}

/** The meaning of the name, as a dictionary entry. */
export function BoloMeaning() {
  return (
    <Section id="bolo" tone="deep" labelledBy="bolo-title" className="overflow-hidden">
      <div className={a.bolo}>
        <p className={a.boloWord} aria-hidden="true">
          Bolo<span>.</span>
        </p>
        <div className={a.entry}>
          <p className="eyebrow">
            <span className="eyebrow-dot" aria-hidden="true" />
            The name
          </p>
          <h2 id="bolo-title" className="display mt-5 text-display-lg text-moon">
            <em>Bolo</em> means “speak.”
          </h2>
          <dl className={a.dict}>
            <div data-lang="hi">
              <dt>Hindi</dt>
              <dd lang="hi">बोलो</dd>
            </div>
            <div data-lang="ur">
              <dt>Urdu</dt>
              <dd lang="ur" dir="rtl">
                بولو
              </dd>
            </div>
          </dl>
          <p className="mt-6 max-w-prose text-lede text-mist">
            That’s the whole idea: your customers speak, and someone answers. In their language, at the hour they
            call, even when your hands are full.
          </p>
        </div>
      </div>
    </Section>
  );
}

/** Why we built it: the county's languages, then the moments a family business can't pick up. */
export function WhyWeBuilt() {
  return (
    <>
      <Section id="languages" labelledBy="languages-title">
        <div className={a.why}>
          <div>
            <SectionHeading
              id="languages-title"
              eyebrow="Why we built it"
              title={
                <>
                  Our county speaks <em>more than English.</em>
                </>
              }
            />
            <div className="mt-6 max-w-prose space-y-4 text-lede text-mist">
              <p>
                More than 4 in 10 people in {site.area.split(",")[0]} speak a language other than English at home. We hear it
                every day: at school, at the grocery store, at the restaurants our families love.
              </p>
              <p>
                Many of those restaurants, salons, auto shops and tutoring centers are run by families who are busy doing
                the actual work. When the phone rings, someone’s hands are full.
              </p>
            </div>
            <ul className={a.cities} aria-label="Cities we serve">
              {site.cities.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </div>
          <figure className={a.stat}>
            <p className={a.statNum}>{languageStat.value}</p>
            <figcaption>
              <span className={a.statText}>{languageStat.text}</span>
              <span className={a.statSrc}>Source: {languageStat.source}</span>
            </figcaption>
          </figure>
        </div>
      </Section>

      <Section id="moments" tone="glow" lang="hi" labelledBy="moments-title">
        <SectionHeading
          id="moments-title"
          eyebrow="The moment we kept seeing"
          dot="red"
          title={
            <>
              The phone rings. <em>Nobody</em> can grab it.
            </>
          }
          lede="Every business has these minutes. The call goes to voicemail, and the customer may just call the next place."
        />
        <ul className={a.moments}>
          {DEMO_CALLS.map((c) => (
            <li key={c.id} className={a.moment} data-lang={c.lang}>
              <p className={a.momentTop}>
                <span className={a.clock}>{c.clock}</span>
                <Badge tone="red">Missed</Badge>
              </p>
              <p className={a.scene}>{c.scene}</p>
              <p className={a.momentFoot}>
                <span>{c.business}</span>
                <LanguageChip code={c.lang} english />
              </p>
            </li>
          ))}
        </ul>
        <p className="mt-4">
          <Badge>Illustration</Badge>
        </p>
        <p className={a.quote}>
          <strong>{missedStat.value}</strong> {missedStat.text} <span>Source: {missedStat.source}</span>
        </p>
      </Section>
    </>
  );
}

const PRINCIPLES = [
  {
    k: "01",
    title: "In person",
    body: "We set up every business face to face. We sit with you, load your menu or services, turn on forwarding and test it together.",
  },
  {
    k: "02",
    title: "In your language",
    body: "We explain everything in the language you’re most comfortable in, and tune BoloLine to your own customers.",
  },
  {
    k: "03",
    title: "You tell us, we fix it",
    body: "New hours, a new dish, a price change? Tell us and BoloLine uses it on the next call.",
  },
];

export function HowWeWork() {
  return (
    <Section id="how-we-work" tone="deep" labelledBy="work-title">
      <SectionHeading
        id="work-title"
        eyebrow="How we work"
        title={
          <>
            Students, <em>on your side</em> of the counter.
          </>
        }
      />
      <ol className={a.principles}>
        {PRINCIPLES.map((p) => (
          <li key={p.k}>
            <span className={a.pk} aria-hidden="true">
              {p.k}
            </span>
            <h3>{p.title}</h3>
            <p>{p.body}</p>
          </li>
        ))}
      </ol>
    </Section>
  );
}
