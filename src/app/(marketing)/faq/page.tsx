import type { Metadata } from "next";
import type { CSSProperties, ReactNode } from "react";
import {
  ExChanges,
  ExCost,
  ExForward,
  ExHangUp,
  ExLanguages,
  ExOrders,
  ExRobot,
  ExSetup,
  ExWrong,
} from "@/components/story/FaqExamples";
import { StoryCta } from "@/components/story/HowParts";
import f from "@/components/story/faq.module.css";
import p from "@/components/story/parts.module.css";
import { Section } from "@/components/ui/Section";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "FAQ",
  description:
    "Does BoloLine sound like a robot? Which languages? What if it gets something wrong? Do I keep my number? Straight answers, each with a small example.",
};

type Faq = { q: string; a: string; example: ReactNode; label: string; tint: string };

const FAQS: Faq[] = [
  {
    q: "Does it sound like a robot?",
    a: "No. BoloLine uses natural-sounding voices and replies quickly, like a person would. It still tells callers early on that they are speaking with an AI assistant for your business, because being honest with your customers matters. Call the demo and judge for yourself.",
    example: <ExRobot />,
    label: "How a call opens",
    tint: "var(--color-glow-teal)",
  },
  {
    q: "Which languages does it speak?",
    a: "English, Hindi, Urdu, Spanish, Vietnamese and Mandarin. It greets callers in English, offers your customers’ main other language, and switches whenever the caller speaks one of the others.",
    example: <ExLanguages />,
    label: "Six languages",
    tint: "var(--color-lang-hi)",
  },
  {
    q: "What if it gets something wrong?",
    a: "BoloLine only answers from the information you give us: hours, address, menu or services, prices and policies. If it doesn’t know, it says so and takes a message instead of guessing. It never makes up prices or promises. Orders and bookings are requests that you confirm, so nothing is final until you say so. You can read every call’s transcript in your dashboard.",
    example: <ExWrong />,
    label: "How it decides",
    tint: "var(--color-glow-amber)",
  },
  {
    q: "Do I keep my number?",
    a: "Yes. You keep your existing number. We turn on conditional call forwarding, so calls you don’t answer, or that come in while you’re busy, go to BoloLine. You can also list your BoloLine number as an after-hours line.",
    example: <ExForward />,
    label: "Where a call goes",
    tint: "var(--color-glow-red)",
  },
  {
    q: "Is it hard to set up?",
    a: "Not for you. Our team visits your business, sets it up with you in your language, loads in your menu or services, turns on call forwarding and tests it with you. It takes about an hour.",
    example: <ExSetup />,
    label: "The setup visit",
    tint: "var(--color-glow-amber)",
  },
  {
    q: "What does it cost?",
    a: `$${site.pricing.setupDollars} for setup plus $${site.pricing.monthlyDollars} a month, month-to-month, cancel anytime. That’s our founding rate, for our first ${site.pricing.foundingSpots} businesses.`,
    example: <ExCost />,
    label: "Founding rate",
    tint: "var(--color-glow-teal)",
  },
  {
    q: "Can it take orders or bookings?",
    a: "Yes. It takes pickup order requests for restaurants and booking requests for salons, auto shops and tutoring centers. You get a text right away and confirm or decline from your dashboard, and the caller gets a text in their language. It doesn’t take payment on the phone.",
    example: <ExOrders />,
    label: "The text you get",
    tint: "var(--color-lang-es)",
  },
  {
    q: "What happens if a caller hangs up early?",
    a: "They get one text in their language with your business name and hours, saying they can reply or call back. Anyone who replies STOP never gets another text.",
    example: <ExHangUp />,
    label: "The text they get",
    tint: "var(--color-lang-hi)",
  },
  {
    q: "Can I change my hours or prices later?",
    a: "Yes. Update them in your dashboard, or tell our team, and BoloLine uses the new information on the next call.",
    example: <ExChanges />,
    label: "In your dashboard",
    tint: "var(--color-glow-teal)",
  },
];

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQS.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
};

export default function FaqPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <section className={p.hero} aria-labelledby="faq-title">
        <span className={p.heroGlow} aria-hidden="true" />
        <div className="mx-auto w-full max-w-site px-gutter">
          <p className="eyebrow">
            <span className="eyebrow-dot" aria-hidden="true" />
            FAQ · {FAQS.length} questions
          </p>
          <h1 id="faq-title" className="display mt-5 max-w-4xl text-balance text-display-xl text-moon">
            Questions owners <em className="text-voice">ask us.</em>
          </h1>
          <p className="mt-6 max-w-prose text-pretty text-lede text-mist">
            Straight answers, each with a small example of what it looks like on a real call.
          </p>
        </div>
      </section>

      <Section id="questions" tight labelledBy="faq-title" className="pt-0">
        <ol className={f.list}>
          {FAQS.map((item, i) => (
            <li key={item.q}>
              <details className={f.item} open={i === 0} style={{ "--tint": item.tint } as CSSProperties}>
                <summary className={f.summary}>
                  <span className={f.num} aria-hidden="true">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <h2 className={f.q}>{item.q}</h2>
                  <span className={f.plus} aria-hidden="true" />
                </summary>
                <div className={f.body}>
                  <p className={f.answer}>{item.a}</p>
                  <div className={f.example}>
                    <span className={f.exLabel}>Example · {item.label}</span>
                    {item.example}
                  </div>
                </div>
              </details>
            </li>
          ))}
        </ol>
      </Section>

      <StoryCta
        title={
          <>
            Still wondering? <em>Call it.</em>
          </>
        }
        lede="The fastest answer is the demo line: ask it anything, in any of six languages. Or tell us about your business and we’ll come to you."
      />
    </>
  );
}
