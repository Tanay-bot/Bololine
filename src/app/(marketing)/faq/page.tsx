import type { Metadata } from "next";
import { CtaBand } from "@/components/CtaBand";
import { PageHero, Section } from "@/components/Section";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "FAQ",
  description: "Does BoloLine sound like a robot? Which languages? What if it gets something wrong? Do I keep my number? Answers here.",
};

const FAQS: { q: string; a: string }[] = [
  {
    q: "Does it sound like a robot?",
    a: "No. BoloLine uses natural-sounding voices and replies quickly, like a person would. It still tells callers early on that they are speaking with an AI assistant for your business, because being honest with your customers matters. Call the demo and judge for yourself.",
  },
  {
    q: "Which languages does it speak?",
    a: "English, Hindi, Urdu, Spanish, Vietnamese and Mandarin. It greets callers in English, offers your customers’ main other language, and switches whenever the caller speaks one of the others.",
  },
  {
    q: "What if it gets something wrong?",
    a: "BoloLine only answers from the information you give us: hours, address, menu or services, prices and policies. If it doesn’t know, it says so and takes a message instead of guessing. It never makes up prices or promises. Orders and bookings are requests that you confirm, so nothing is final until you say so. You can read every call’s transcript in your dashboard.",
  },
  {
    q: "Do I keep my number?",
    a: "Yes. You keep your existing number. We turn on conditional call forwarding, so calls you don’t answer, or that come in while you’re busy, go to BoloLine. You can also list your BoloLine number as an after-hours line.",
  },
  {
    q: "Is it hard to set up?",
    a: "Not for you. Our team visits your business, sets it up with you in your language, loads in your menu or services, turns on call forwarding and tests it with you. It takes about an hour.",
  },
  {
    q: "What does it cost?",
    a: `$${site.pricing.setupDollars} for setup plus $${site.pricing.monthlyDollars} a month, month-to-month, cancel anytime. That’s our founding rate, for our first ${site.pricing.foundingSpots} businesses.`,
  },
  {
    q: "Can it take orders or bookings?",
    a: "Yes. It takes pickup order requests for restaurants and booking requests for salons, auto shops and tutoring centers. You get a text right away and confirm or decline from your dashboard, and the caller gets a text in their language. It doesn’t take payment on the phone.",
  },
  {
    q: "What happens if a caller hangs up early?",
    a: "They get one text in their language with your business name and hours, saying they can reply or call back. Anyone who replies STOP never gets another text.",
  },
  {
    q: "Can I change my hours or prices later?",
    a: "Yes. Update them in your dashboard, or text us, and BoloLine uses the new information on the next call.",
  },
];

export default function FaqPage() {
  return (
    <>
      <PageHero eyebrow="FAQ" title="Questions owners ask us" />
      <Section>
        <div className="max-w-3xl space-y-3">
          {FAQS.map((f) => (
            <details key={f.q} className="group rounded-2xl border border-ink/10 bg-white">
              <summary className="flex cursor-pointer items-center justify-between gap-4 px-5 py-4 text-lg font-bold">
                {f.q}
                <span className="text-2xl text-teal-brand transition-transform group-open:rotate-45" aria-hidden="true">
                  +
                </span>
              </summary>
              <p className="px-5 pb-5 text-ink-soft">{f.a}</p>
            </details>
          ))}
        </div>
      </Section>
      <CtaBand />
    </>
  );
}
