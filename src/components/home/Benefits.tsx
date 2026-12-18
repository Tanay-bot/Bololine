import type { CSSProperties } from "react";
import { LANGUAGES } from "@/lib/options";
import { Reveal } from "@/components/motion/Reveal";
import { Badge } from "@/components/ui/Badge";
import { DEMO_CALLS } from "@/components/ui/call-script";
import { LanguageChip } from "@/components/ui/LanguageChip";
import { OwnerNotification } from "@/components/ui/OwnerNotification";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import s from "./home.module.css";

// Three benefits, each with a small piece of the product as its picture.
// The call log answers the 78% right above it: each "Missed" flips to
// "Answered" as it scrolls into the middle of the screen.
export function Benefits() {
  const booking = DEMO_CALLS.find((c) => c.id === "salons")!;
  return (
    <Section tone="deep" labelledBy="benefits-title" className={s.cv}>
      <SectionHeading
        id="benefits-title"
        eyebrow="Why BoloLine"
        title={
          <>
            So BoloLine <em className="text-voice">picks up.</em>
          </>
        }
        lede="A receptionist that picks up when you can’t, speaks your customers’ language, and only says what you’ve told it."
      />

      <ul className={s.benefits}>
        <Reveal as="li" className={s.benefit}>
          <div className={s.benefitArt}>
            <ol className={s.log} aria-label="Illustration: calls BoloLine answered">
              {DEMO_CALLS.map((c, i) => (
                <li key={c.id} className={s.logRow} data-lang={c.lang} style={{ "--i": i } as CSSProperties}>
                  <span className={s.logTime}>{c.clock}</span>
                  <span className={s.logWho}>
                    <span className={s.logName}>{c.business}</span>
                    <span lang={c.lang} dir={c.dir} className={s.logLang}>
                      {c.nativeName}
                    </span>
                  </span>
                  <span className={s.logStatus}>
                    <span className={s.logMissed} aria-hidden="true">
                      Missed
                    </span>
                    <span className={s.logAnswered}>Answered</span>
                  </span>
                </li>
              ))}
            </ol>
            <Badge className={s.artBadge}>Illustration</Badge>
          </div>
          <h3 className="mt-7 text-display-md text-moon">Never miss a customer</h3>
          <p className="mt-3 text-mist">
            Calls you can’t pick up forward to BoloLine, which answers day or night. Anyone who hangs up early gets one text back.
          </p>
        </Reveal>

        <Reveal as="li" delay={1} className={s.benefit}>
          <div className={`${s.benefitArt} ${s.artCenter}`}>
            <LanguageChip code="ur" variant="detected" />
            <div className={s.chipCloud}>
              {LANGUAGES.map((l) => (
                <LanguageChip key={l.code} code={l.code} variant="solid" />
              ))}
            </div>
          </div>
          <h3 className="mt-7 text-display-md text-moon">Speaks their language</h3>
          <p className="mt-3 text-mist">
            It tells callers up front that it’s an AI assistant, then talks with them in English, Hindi, Urdu, Spanish, Vietnamese or Mandarin, and switches when they do.
          </p>
        </Reveal>

        <Reveal as="li" delay={2} className={s.benefit}>
          <div className={`${s.benefitArt} ${s.artCenter}`}>
            <OwnerNotification
              title={booking.notice.title}
              detail={booking.notice.detail}
              meta={`${booking.business} · caller spoke ${booking.langName}`}
            />
            <div className={s.replies} aria-hidden="true">
              <span className={s.replyYes}>Open dashboard</span>
              <span className={s.replyNo}>Call back</span>
            </div>
          </div>
          <h3 className="mt-7 text-display-md text-moon">You stay in charge</h3>
          <p className="mt-3 text-mist">
            It answers only from your hours, menu and prices, and takes a message when it doesn’t know. Every request texts you, and you
            confirm it from your dashboard.
          </p>
        </Reveal>
      </ul>
    </Section>
  );
}
