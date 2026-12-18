import Link from "next/link";
import { getIndustry } from "@/lib/industries";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { CallButton } from "@/components/ui/CallButton";
import { DEMO_CALLS } from "@/components/ui/call-script";
import { LanguageChip } from "@/components/ui/LanguageChip";
import { OwnerNotification } from "@/components/ui/OwnerNotification";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { TranscriptBubble } from "@/components/ui/TranscriptBubble";
import { STEPS } from "./steps";
import p from "./parts.module.css";

const spice = DEMO_CALLS[0];
const sample = getIndustry("restaurants").sample;

/* ---------- Hero step rail: four big links that skip into the story ---------- */

export function StepRail() {
  return (
    <nav aria-label="The four steps" className={p.rail}>
      <span className={p.railLine} aria-hidden="true">
        <i />
      </span>
      <ol>
        {STEPS.map((st) => (
          <li key={st.id} data-n={st.n}>
            <a href={`#${st.id}`}>
              <b aria-hidden="true">{String(st.n).padStart(2, "0")}</b>
              <span className={p.railShort}>
                {st.short} <span aria-hidden="true">· {st.clock}</span>
              </span>
              <span className={p.railTitle}>{st.title}</span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

/* ---------- Hero call log (desktop): the call the story follows ---------- */

export function CallLog() {
  return (
    <aside className={p.log} aria-label="The call this page follows">
      <p className={p.logHead}>
        <span className="kicker">One call, start to finish</span>
        <Badge>Illustration</Badge>
      </p>
      <p className={p.logBiz}>
        {spice.business}
        <small>{spice.place}</small>
      </p>
      <ol>
        {STEPS.map((st) => (
          <li key={st.id} data-n={st.n}>
            <time>{st.clock}</time>
            <span>{st.log}</span>
          </li>
        ))}
        <li data-n="5">
          <time>Nov 1</time>
          <span>Monthly report arrives</span>
        </li>
      </ol>
      <p className={p.logFoot}>
        Caller spoke <LanguageChip code={spice.lang} english />
      </p>
    </aside>
  );
}

/* ---------- What your caller hears ---------- */

/** Splits the greeting so the "I'm … AI assistant." sentence can be highlighted. */
function honestGreeting(text: string) {
  const m = text.match(/I’m [^.]*AI assistant\./);
  if (!m || m.index === undefined) return text;
  return (
    <>
      {text.slice(0, m.index)}
      <mark className={p.mark}>{m[0]}</mark>
      {text.slice(m.index + m[0].length)}
    </>
  );
}

export function CallerHears() {
  return (
    <Section id="caller-hears" tone="deep" labelledBy="hears-title">
      <SectionHeading
        id="hears-title"
        eyebrow="On every call"
        title={
          <>
            What your caller <em>hears</em>
          </>
        }
        lede="Short, honest and useful. Here’s the Spice Garden call from the story, beat by beat."
      />
      <ol className={p.beats}>
        <li className={p.beat}>
          <div className={p.beatArt} aria-hidden="true">
            <span className={p.rings}>
              <i />
              <i />
              <b>Picked up</b>
            </span>
          </div>
          <h3>A quick, friendly pickup</h3>
          <p>Within two rings of reaching BoloLine, a greeting that names your business, in English, then an offer in your customers’ main other language.</p>
        </li>
        <li className={p.beat}>
          <div className={p.beatArt}>
            <TranscriptBubble who="agent" label="BoloLine · first line">
              {honestGreeting(sample.lines[0].text)}
            </TranscriptBubble>
          </div>
          <h3>An honest introduction</h3>
          <p>Early in the call it says it is an AI assistant for your business.</p>
        </li>
        <li className={p.beat}>
          <div className={p.beatArt}>
            <TranscriptBubble who="agent" voice="hi" label="BoloLine · in Hindi, translated">
              {sample.lines[2].text}
            </TranscriptBubble>
            <span className={p.source}>
              <span aria-hidden="true">↳</span> From your info: Hours
            </span>
          </div>
          <h3>Real answers, never made up</h3>
          <p>
            Hours, address, menu or services, prices and policies, only from what you gave us. If it doesn’t know, it says
            so and takes a message.
          </p>
        </li>
        <li className={p.beat}>
          <div className={p.beatArt}>
            <span className={p.urgent}>
              <Badge tone="red">Urgent</Badge>
              <span>Message texted to you right away</span>
            </span>
          </div>
          <h3>A short, polite call</h3>
          <p>It keeps calls brief. If the caller asks for a person or it’s urgent, it takes a message marked urgent and texts you right away.</p>
        </li>
      </ol>
    </Section>
  );
}

/* ---------- What you get ---------- */

const REPORT_LINES = ["Calls answered", "After-hours calls", "Missed calls texted back", "Bookings and orders taken", "Top questions"];

export function YouGet() {
  return (
    <Section id="you-get" labelledBy="get-title">
      <SectionHeading
        id="get-title"
        eyebrow="After every call"
        dot="amber"
        title={
          <>
            What <em>you</em> get
          </>
        }
        lede="Everything lands in English, on your phone, with nothing new to learn."
      />
      <ul className={p.gets}>
        <li className={p.get}>
          <div className={p.getArt}>
            <OwnerNotification title={spice.notice.title} detail={spice.notice.detail} meta={`${spice.business} · caller spoke ${spice.langName}`} />
          </div>
          <h3>A text for every request</h3>
          <p>Name, number and a one-line English summary for each message, booking or order.</p>
        </li>
        <li className={p.get}>
          <div className={`${p.getArt} ${p.dash}`}>
            <p className={p.dashHead}>
              <span>Dashboard</span>
              <span>Today</span>
            </p>
            <ul>
              {DEMO_CALLS.map((c) => (
                <li key={c.id}>
                  <LanguageChip code={c.lang} />
                  <span className={p.dashWhat}>
                    {c.notice.title.replace(/^New (\w)/, (_, ch: string) => ch.toUpperCase())}
                    <small>{c.business}</small>
                  </span>
                  <span className={p.dashAct} aria-hidden="true">
                    Confirm
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <h3>A dashboard</h3>
          <p>Every call with its language, length, outcome, summary and full transcript. Confirm or decline requests with one tap.</p>
        </li>
        <li className={p.get}>
          <div className={`${p.getArt} ${p.report}`}>
            <p className={p.reportHead}>
              <span className={p.cal} aria-hidden="true">
                <small>1st</small>
              </span>
              <span>
                <span className="kicker">Monthly report</span>
                <b>{spice.business}</b>
              </span>
            </p>
            <ul>
              {REPORT_LINES.map((l, i) => (
                <li key={l} style={{ "--w": `${[88, 54, 32, 64][i]}%` } as React.CSSProperties}>
                  <span>{l}</span>
                  <b aria-hidden="true">
                    <i />
                  </b>
                </li>
              ))}
            </ul>
          </div>
          <h3>A monthly report</h3>
          <p>Calls answered, after-hours calls, missed calls texted back, bookings and orders taken, and your callers’ top questions. Texted or emailed to you on the first of each month.</p>
        </li>
      </ul>
      <p className="mt-6">
        <Badge>Illustrations</Badge>
      </p>
    </Section>
  );
}

/* ---------- Closing call to action (shared by the story pages) ---------- */

export function StoryCta({ id = "cta", title, lede }: { id?: string; title?: React.ReactNode; lede?: React.ReactNode }) {
  return (
    <Section id={id} tone="glow" labelledBy={`${id}-title`} className="overflow-hidden">
      <div className={p.cta}>
        <SectionHeading
          id={`${id}-title`}
          eyebrow="Your turn"
          align="center"
          title={
            title ?? (
              <>
                Hear it <em>for yourself.</em>
              </>
            )
          }
          lede={lede ?? `Call the demo line and ask ${spice.business} anything, in any of six languages. Then let’s set up yours.`}
        />
        <div className="mt-9 flex flex-col items-center gap-4">
          <CallButton />
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
            <Button href="/get-started" variant="secondary">
              Get started
            </Button>
            <Link href="/pricing" className="link-glow inline-flex min-h-11 items-center">
              See pricing
            </Link>
          </div>
        </div>
      </div>
    </Section>
  );
}
