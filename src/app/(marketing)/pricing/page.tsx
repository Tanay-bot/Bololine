import type { Metadata } from "next";
import type { ReactNode } from "react";
import { FoundingTicket } from "@/components/conversion/FoundingTicket";
import { IncludedReceipt } from "@/components/conversion/IncludedReceipt";
import p from "@/components/conversion/pricing.module.css";
import { Reveal } from "@/components/motion/Reveal";
import { Button } from "@/components/ui/Button";
import { CallButton } from "@/components/ui/CallButton";
import { Card } from "@/components/ui/Card";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Pricing",
  description: `$${site.pricing.setupDollars} setup plus $${site.pricing.monthlyDollars} a month. Founding rate for the first ${site.pricing.foundingSpots} businesses. Month-to-month, cancel anytime, billed by invoice.`,
};

const INCLUDED = [
  "Your own local BoloLine phone number",
  "Answers in English, Hindi, Urdu, Spanish, Vietnamese and Mandarin",
  "In-person setup at your business, in your language",
  "Tuned to your menu, services, hours and prices",
  "Order, booking and message requests sent to you by text",
  "Text-back for callers who hang up early",
  "Owner dashboard with every call and transcript",
  "Monthly report of calls answered and customers recovered",
  "Changes to your hours, menu or prices whenever you need them",
];

const icon = (d: ReactNode) => (
  <span className={p.billIcon} aria-hidden="true">
    <svg viewBox="0 0 24 24">{d}</svg>
  </span>
);

const BILLING = [
  {
    title: "Month-to-month",
    body: "No contracts. You stay because it’s working, not because you signed for a year.",
    icon: icon(
      <>
        <rect x="3.5" y="5" width="17" height="15" rx="3" />
        <path d="M3.5 10h17M8 3v4M16 3v4" />
      </>,
    ),
  },
  {
    title: "Cancel anytime",
    body: "Tell us and it stops. Service ends at the end of the month you paid for.",
    icon: icon(
      <>
        <circle cx="12" cy="12" r="8.5" />
        <path d="M9 9l6 6M15 9l-6 6" />
      </>,
    ),
  },
  {
    title: "Billed by invoice",
    body: "No card on this site. We send an invoice for the setup and each month.",
    icon: icon(
      <>
        <path d="M6 3h12v18l-3-2-3 2-3-2-3 2z" />
        <path d="M9 8h6M9 12h6" />
      </>,
    ),
  },
  {
    title: "You keep your number",
    body: "Missed calls forward to BoloLine. If you cancel, we turn forwarding off with you.",
    icon: icon(
      <path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z" />,
    ),
  },
];

export default function PricingPage() {
  return (
    <>
      <section aria-labelledby="pricing-title" className="relative isolate pb-section pt-[clamp(2.5rem,8vw,5.5rem)]">
        <span className={p.heroGlow} aria-hidden="true" />
        <div className="mx-auto w-full max-w-site px-gutter">
          <div className="mx-auto max-w-3xl text-center">
            <p className="eyebrow">
              <span className="eyebrow-dot [--dot:var(--color-glow-amber)]" aria-hidden="true" />
              Pricing · one plan
            </p>
            <h1 id="pricing-title" className="display text-display-xl mt-5 text-balance text-moon">
              One simple plan. <em className="text-voice">Every language.</em>
            </h1>
            <p className="mx-auto mt-5 max-w-prose text-pretty text-lede text-mist">
              No contracts, no per-call fees, no surprises.
            </p>
          </div>

          <div className="mt-10 sm:mt-14">
            <FoundingTicket />
          </div>

          <div className="mt-10 flex flex-col items-center gap-4 sm:flex-row sm:justify-center sm:gap-6">
            <Button href="/get-started" variant="amber" size="lg" className="w-full sm:w-auto">
              Claim a founding spot <span aria-hidden="true">→</span>
            </Button>
            <Button href="#hear-it" variant="ghost">
              Hear the demo first
            </Button>
          </div>
        </div>
      </section>

      <Section tone="deep" labelledBy="included-title">
        <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)] lg:gap-20">
          <div className="lg:sticky lg:top-[calc(var(--header-h)+48px)]">
            <SectionHeading
              id="included-title"
              eyebrow="Itemized"
              title={
                <>
                  Everything’s <em>included</em>.
                </>
              }
              lede="One price covers the number, all six languages, the setup visit, your dashboard and every change after. Nothing is an add-on."
            />
          </div>
          <IncludedReceipt items={INCLUDED} />
        </div>
      </Section>

      <Section labelledBy="billing-title">
        <SectionHeading
          id="billing-title"
          eyebrow="The fine print, made big"
          title={
            <>
              Billing, in <em>plain words</em>.
            </>
          }
        />
        <ul className={`${p.bills} mt-12`}>
          {BILLING.map((b, i) => (
            <Reveal as="li" key={b.title} delay={(i % 4) as 0 | 1 | 2 | 3}>
              <Card className="grid h-full grid-cols-[auto_minmax(0,1fr)] gap-x-4 sm:block">
                {b.icon}
                <div>
                  <h3 className="display text-display-sm text-moon sm:mt-5">{b.title}</h3>
                  <p className="mt-1.5 text-[15px] leading-relaxed text-mist">{b.body}</p>
                </div>
              </Card>
            </Reveal>
          ))}
        </ul>
      </Section>

      <Section id="hear-it" tone="glow" labelledBy="hear-title" className="text-center">
        <SectionHeading
          id="hear-title"
          align="center"
          eyebrow="Not sure yet?"
          title={
            <>
              Call the demo <em>first</em>.
            </>
          }
          lede="Our demo restaurant, Spice Garden, answers in six languages. Try it in yours, then decide."
        />
        <div className="mt-10 flex flex-col items-center gap-5">
          <CallButton />
          <Button href="/get-started" variant="ghost">
            Or claim a founding spot
          </Button>
        </div>
      </Section>
    </>
  );
}
