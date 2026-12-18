import type { CSSProperties, ReactNode } from "react";
import { getIndustry } from "@/lib/industries";
import { LANGUAGES } from "@/lib/options";
import { DEMO_CALLS } from "@/components/ui/call-script";
import { LanguageChip } from "@/components/ui/LanguageChip";
import { LogoMark } from "@/components/ui/Logo";
import { OwnerNotification } from "@/components/ui/OwnerNotification";
import { PricingTag } from "@/components/ui/PricingTag";
import { TranscriptBubble } from "@/components/ui/TranscriptBubble";
import f from "./faq.module.css";

// One small, honest example per FAQ answer. Decorative pieces are
// aria-hidden; anything with words a reader needs stays readable.

const spice = DEMO_CALLS[0];
const greeting = getIndustry("restaurants").sample.lines[0].text;

function highlightAi(text: string): ReactNode {
  const m = text.match(/I’m [^.]*AI assistant\./);
  if (!m || m.index === undefined) return text;
  return (
    <>
      {text.slice(0, m.index)}
      <mark className={f.mark}>{m[0]}</mark>
      {text.slice(m.index + m[0].length)}
    </>
  );
}

function Wave() {
  return (
    <span className={f.wave} aria-hidden="true">
      {Array.from({ length: 22 }, (_, i) => (
        <i key={i} style={{ "--i": i, height: `${20 + ((i * 37) % 9) * 9}%` } as CSSProperties} />
      ))}
    </span>
  );
}

export function ExRobot() {
  return (
    <div className={f.exCol}>
      <Wave />
      <TranscriptBubble who="agent" label={`BoloLine · ${spice.business}`}>
        {highlightAi(greeting)}
      </TranscriptBubble>
    </div>
  );
}

export function ExLanguages() {
  return (
    <ul className={f.chips} aria-label="Languages">
      {LANGUAGES.map((l) => (
        <li key={l.code}>
          <LanguageChip code={l.code} variant="solid" english />
        </li>
      ))}
    </ul>
  );
}

export function ExWrong() {
  return (
    <div className={f.branch}>
      <p className={f.node}>A caller asks a question</p>
      <div className={f.forks}>
        <div className={f.fork} data-tone="teal">
          <span className={f.forkIf}>It’s in your info</span>
          <span className={f.forkThen}>Answers from your info</span>
        </div>
        <div className={f.fork} data-tone="amber">
          <span className={f.forkIf}>It isn’t</span>
          <span className={f.forkThen}>Says so and takes a message</span>
        </div>
      </div>
    </div>
  );
}

function PhoneIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z"
      />
    </svg>
  );
}

export function ExForward() {
  return (
    <ol className={f.flow} aria-label="Where a call goes">
      <li data-tone="amber">
        <span className={f.flowIcon}>
          <PhoneIcon />
        </span>
        A customer calls your number
      </li>
      <li data-tone="red">
        <span className={f.flowIcon}>
          <PhoneIcon />
        </span>
        No answer, or the line is busy
      </li>
      <li data-tone="teal">
        <LogoMark className={f.flowMark} />
        BoloLine picks up
      </li>
    </ol>
  );
}

const SETUP = ["We visit you", "Load your menu or services", "Turn on forwarding", "Test call, together"];

export function ExSetup() {
  return (
    <div>
      <ol className={f.timeline}>
        {SETUP.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ol>
      <p className={f.total}>
        About <b>1 hour</b>, at your business
      </p>
    </div>
  );
}

export function ExCost() {
  return <PricingTag className={f.price} />;
}

export function ExOrders() {
  const salon = DEMO_CALLS.find((c) => c.id === "salons")!;
  return (
    <div className={f.exCol}>
      <OwnerNotification title={salon.notice.title} detail={salon.notice.detail} meta={`${salon.business} · caller spoke ${salon.langName}`} />
      <p className={f.actions} aria-hidden="true">
        <span data-tone="teal">Confirm</span>
        <span>Decline</span>
      </p>
    </div>
  );
}

export function ExHangUp() {
  return (
    <div className={f.sms}>
      <p className={f.smsBubble}>
        <span className={f.smsHead}>
          1 text, from {spice.business}
          <LanguageChip code={spice.lang} />
        </span>
        Business name and hours, in the caller’s language.
      </p>
      <p className={f.stop}>
        <b>STOP</b> → never texted again
      </p>
    </div>
  );
}

export function ExChanges() {
  return (
    <div className={f.edit}>
      <p className={f.editRow}>
        <span>Hours</span>
        <span className={f.editPen} aria-hidden="true">
          ✎
        </span>
        <span className={f.editState}>Updated</span>
      </p>
      <p className={f.editArrow}>
        <span aria-hidden="true">↳</span> Used on the very next call
      </p>
    </div>
  );
}
