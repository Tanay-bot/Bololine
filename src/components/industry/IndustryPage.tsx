import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/components/motion/Reveal";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { CallButton } from "@/components/ui/CallButton";
import { callFor } from "@/components/ui/call-script";
import { LanguageChip } from "@/components/ui/LanguageChip";
import { PricingTag } from "@/components/ui/PricingTag";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { getIndustry, INDUSTRIES } from "@/lib/industries";
import { site } from "@/lib/site";
import { CallStage } from "./CallStage";
import { LOOKS, type Handling, type Slug } from "./config";
import { RequestSlip } from "./RequestSlip";
import { Scene } from "./Scene";
import { SceneShell } from "./SceneShell";
import s from "./industry.module.css";

export function industryMetadata(slug: Slug): Metadata {
  const industry = getIndustry(slug);
  return {
    title: `${industry.name}: an AI receptionist that speaks ${industry.sample.language}`,
    description: industry.intro,
  };
}

/** "First sentence. Second sentence." → plain first sentence, serif-accented second. */
function splitTitle(title: string): [string, string] {
  const m = /^(.+?[.?!])\s+(.+)$/.exec(title);
  return m ? [m[1], m[2]] : [title, ""];
}

const KIND_LABEL: Record<Handling["kind"], string> = {
  info: "Answered from your info",
  request: "Taken down as a request",
  message: "Taken as a message",
};

function MissedIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={s.missedIcon}>
      <path
        fill="currentColor"
        d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z"
      />
      <path d="M14 3l6 6M20 3l-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function IndustryPage({ slug }: { slug: Slug }) {
  const industry = getIndustry(slug);
  const look = LOOKS[slug];
  const call = callFor(slug);
  const [titleA, titleB] = splitTitle(industry.title);
  const missedStat = site.stats[0];
  const others = INDUSTRIES.filter((i) => i.slug !== slug);
  const nativeName = call.nativeName;

  return (
    <div data-lang={look.lang} className={s.page}>
      {/* ---------------- Hero ---------------- */}
      <section aria-labelledby="industry-title" className={s.hero}>
        <div className={s.heroArt}>
          <SceneShell phase="loop" className={s.heroScene}>
            <Scene slug={slug} id={`${slug}-hero`} fit="xMaxYMid slice" />
          </SceneShell>
          <div className={s.heroArtUi} aria-hidden="true">
            <span className={s.ringPill}>
              <i /> Ringing<span className={s.pillMore}> · nobody free</span>
            </span>
          </div>
          <Badge className={s.heroIllo}>Illustration</Badge>
        </div>
        <div className={s.heroInner}>
          <div className={s.heroText}>
            <p className="eyebrow [--dot:var(--lang)]">
              <span className="eyebrow-dot" aria-hidden="true" />
              {look.eyebrow}
              <span className={s.eyebrowWhere}> · Fort Bend County</span>
            </p>
            <h1 id="industry-title" className={`display ${s.h1}`}>
              {titleA}
              {titleB && (
                <>
                  <br />
                  <em className={s.h1Accent}>{titleB}</em>
                </>
              )}
            </h1>
            <p className={`text-lede text-mist ${s.heroLede}`}>{industry.intro}</p>
            <div className={s.heroCtas}>
              <CallButton size="md" />
              <a href="#sample-call" className={`link-glow ${s.heroLink}`}>
                Watch a sample call <span aria-hidden="true">↓</span>
              </a>
            </div>
            <p className={s.heroCaption}>
              <span className="kicker">Sample call in</span> <LanguageChip code={call.lang} english />
              <span className={s.heroCaptionSep} aria-hidden="true">
                ·
              </span>
              <span className="text-haze">{look.sceneCaption}</span>
            </p>
          </div>
        </div>
      </section>

      {/* ---------------- Pains ---------------- */}
      <Section tone="deep" labelledBy="pains-title" containerClassName={s.painsGrid}>
        <div>
          <SectionHeading
            id="pains-title"
            eyebrow="Sound familiar?"
            dot="red"
            title={
              <>
                Why the phone <em>goes unanswered</em>
              </>
            }
            lede={`Nobody at ${look.owner} is ignoring callers. Everyone is just busy doing the work.`}
          />
          <p className={s.statNote}>
            <strong className="text-glow-red-soft">{missedStat.value}</strong> {missedStat.text}{" "}
            <span className="text-haze">Source: {missedStat.source}.</span>
          </p>
        </div>
        <ol className={s.missedStack}>
          {industry.pains.map((pain, i) => (
            <Reveal as="li" key={pain} delay={(i + 1) as 1 | 2 | 3} className={s.missed}>
              <span className={s.missedBadge}>
                <MissedIcon />
              </span>
              <span className="min-w-0">
                <span className={s.missedKicker}>Missed call</span>
                <span className={s.missedText}>{pain}</span>
              </span>
            </Reveal>
          ))}
        </ol>
      </Section>

      {/* ---------------- Questions ---------------- */}
      <Section labelledBy="questions-title">
        <SectionHeading
          id="questions-title"
          eyebrow="Questions it answers"
          dot={look.lang}
          title={
            <>
              Asked all day. <em>Answered from your info.</em>
            </>
          }
          lede="BoloLine answers only from the hours, prices and details you give us. It never guesses. Here is what your callers ask, and how each one is handled."
        />
        <ul className={s.legend} aria-label="How questions are handled">
          {(["info", "request", "message"] as const).map((k) => (
            <li key={k} data-kind={k}>
              <i aria-hidden="true" />
              {KIND_LABEL[k]}
            </li>
          ))}
        </ul>
        <ul className={s.questions}>
          {industry.questions.map((q, i) => {
            const h = look.handling[i] ?? { kind: "info", label: "From your info" };
            return (
              <Reveal as="li" key={q} delay={((i % 3) + 1) as 1 | 2 | 3} className={s.q} data-paper={look.paper} data-kind={h.kind}>
                <span className={s.qHole} aria-hidden="true" />
                <span className={s.qKicker}>Caller asks</span>
                <span className={s.qText}>“{q}”</span>
                <span className={s.qHow}>
                  <i aria-hidden="true" />
                  {h.label}
                </span>
              </Reveal>
            );
          })}
          <Reveal as="li" delay={2} className={s.unknown}>
            <span className={s.unknownKicker}>And when it doesn’t know?</span>
            <span className={s.unknownLine}>
              <span className={s.unknownWho}>BoloLine</span>
              “I’m not sure about that, so I won’t guess. Can I take a message for {look.owner}?”
            </span>
            <span className={s.unknownNote}>It says so, takes a message, and texts it to you with the caller’s number.</span>
          </Reveal>
        </ul>
      </Section>

      {/* ---------------- What it takes down ---------------- */}
      <Section tone="deep" labelledBy="takes-title" containerClassName={s.takesGrid}>
        <div className={s.takesCopy}>
          <SectionHeading
            id="takes-title"
            eyebrow="What it takes down"
            dot="amber"
            title={
              <>
                It writes it down. <em>You make the call.</em>
              </>
            }
            lede="Every request is texted to you after the call. You confirm it. BoloLine never books, promises or charges anything on its own, and nobody pays over the phone."
          />
          <ol className={s.takes}>
            {industry.takes.map((t, i) => (
              <Reveal as="li" key={t.label} delay={(i + 1) as 1 | 2 | 3} className={s.take}>
                <span className={s.takeNum} aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span>
                  <span className={s.takeLabel}>{t.label}</span>
                  <span className={s.takeDetail}>{t.detail}</span>
                </span>
              </Reveal>
            ))}
          </ol>
        </div>
        <Reveal variant="scale" className={s.slipWrap}>
          <RequestSlip call={call} paper={look.paper} />
        </Reveal>
      </Section>

      {/* ---------------- Sample call (signature) ---------------- */}
      <Section id="sample-call" tone="glow" lang={look.lang} labelledBy="call-title" className={s.callSection}>
        <SectionHeading
          id="call-title"
          eyebrow={`Sample call · ${industry.sample.language}`}
          dot={look.lang}
          align="center"
          title={
            <>
              Watch it answer <em>in {industry.sample.language}.</em>
            </>
          }
          lede={`A sample call to ${industry.sample.business}. The caller speaks ${industry.sample.language}; the owner gets the request by text.`}
        />
        <div className={s.stageWrap}>
          <CallStage
            slug={slug}
            afterCall={industry.sample.afterCall}
            scene={<Scene slug={slug} id={`${slug}-call`} fit="xMaxYMid slice" />}
          />
        </div>
      </Section>

      {/* ---------------- Closer ---------------- */}
      <Section labelledBy="closer-title" className={s.closer}>
        <span className={s.watermark} lang={call.lang} aria-hidden="true">
          {nativeName}
        </span>
        <div className={s.closerInner}>
          <SectionHeading
            id="closer-title"
            eyebrow="Get BoloLine"
            dot={look.lang}
            align="center"
            title={
              <>
                {look.closer[0]} <em>{look.closer[1]}</em>
              </>
            }
            lede="Our team sets it up with you in person, in your language. You keep your number; only the calls you can’t pick up go to BoloLine."
          />
          <div className={s.closerCtas}>
            <CallButton />
            <Button href="/get-started" variant="secondary" size="lg">
              Get started
            </Button>
          </div>
          <p className={s.closerPrice}>
            <PricingTag variant="inline" />
          </p>
        </div>

        <nav aria-label="Other industries" className={s.others}>
          <p className="kicker">Also built for</p>
          <ul>
            {others.map((o) => {
              const oc = callFor(o.slug);
              return (
                <li key={o.slug}>
                  <Link href={`/${o.slug}`} className={s.other} data-lang={oc.lang}>
                    <span className={s.otherName}>{o.name}</span>
                    <span className={s.otherLang}>
                      Sample call in <span lang={oc.lang}>{oc.nativeName}</span>
                    </span>
                    <span aria-hidden="true" className={s.otherArrow}>
                      →
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </Section>
    </div>
  );
}
