import type { CSSProperties, ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import s from "./home.module.css";

const ICON = {
  visit: (
    <path d="M4 20v-1.5A4.5 4.5 0 0 1 8.5 14h3a4.5 4.5 0 0 1 4.5 4.5V20M10 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM17 6.5h4M19 4.5v4" />
  ),
  forward: <path d="M7 4h3l1.5 4-2 1.3a10 10 0 0 0 5.2 5.2l1.3-2 4 1.5v3a2 2 0 0 1-2 2A15 15 0 0 1 5 6a2 2 0 0 1 2-2zM15 3h6v6M21 3l-6 6" />,
  speak: <path d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-6l-5 4v-4H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM7.5 11c1.2-1.8 2.2-1.8 3 0s1.8 1.8 3 0 1.8-1.8 3 0" />,
  text: <path d="M8 3h8a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM10 18h4M9 8h6M9 11h4" />,
} satisfies Record<string, ReactNode>;

const STEPS: { title: string; body: string; icon: keyof typeof ICON }[] = [
  {
    title: "We set it up in person",
    body: "Our team visits your business and sets everything up with you, in your language.",
    icon: "visit",
  },
  {
    title: "Your missed calls forward to BoloLine",
    body: "You keep your number. Calls you don’t pick up go to BoloLine.",
    icon: "forward",
  },
  {
    title: "It answers in your customer’s language",
    body: "It says it’s an AI assistant, answers from your info, and takes requests and messages.",
    icon: "speak",
  },
  {
    title: "You get texts and a monthly report",
    body: "Every request texts you to confirm. Each month you see every call it caught.",
    icon: "text",
  },
];

/** The four steps, short, on one glowing line. Links to /how-it-works. */
export function HowSteps() {
  return (
    <Section labelledBy="how-title" className={s.cv}>
      <div className={s.howHead}>
        <SectionHeading
          id="how-title"
          eyebrow="How it works"
          title={
            <>
              Set up in one visit. <em>Working the same day.</em>
            </>
          }
        />
        <Button href="/how-it-works" variant="secondary" className={s.howLink}>
          See how it works <span aria-hidden="true">→</span>
        </Button>
      </div>
      <div className={s.how}>
        <span className={s.howLine} aria-hidden="true">
          <span className={s.howPulse} />
        </span>
        <ol className={s.howSteps}>
          {STEPS.map((step, i) => (
            <li key={step.title} className={s.howStep} style={{ "--i": i } as CSSProperties}>
              <span className={s.howNode} aria-hidden="true">
                <svg viewBox="0 0 24 24">{ICON[step.icon]}</svg>
              </span>
              <span className={s.howNo} aria-hidden="true">
                0{i + 1}
              </span>
              <h3 className="mt-2 text-display-sm text-moon">{step.title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-mist">{step.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </Section>
  );
}
