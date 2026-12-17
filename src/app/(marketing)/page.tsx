import Link from "next/link";
import { CtaBand } from "@/components/CtaBand";
import { DemoCallButton } from "@/components/DemoCallButton";
import { HearIt } from "@/components/HearIt";
import { HowItWorksSteps } from "@/components/HowItWorksSteps";
import { LanguageLines } from "@/components/LanguageLines";
import { Section } from "@/components/Section";
import { WaitlistForm } from "@/components/WaitlistForm";
import { INDUSTRIES } from "@/lib/industries";
import { site } from "@/lib/site";

const BENEFITS = [
  {
    title: "Never miss a customer",
    body: "Calls you can’t pick up go to BoloLine, which answers within two rings, day or night. Anyone who hangs up early gets a text back.",
  },
  {
    title: "Speaks their language",
    body: "English, Hindi, Urdu, Spanish, Vietnamese and Mandarin. When the caller switches languages, BoloLine switches too.",
  },
  {
    title: "You stay in charge",
    body: "It answers only from your hours, menu and prices. Every order, booking and message texts you, and you confirm with one tap.",
  },
];

export default function HomePage() {
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-sand px-4 pb-16 pt-12 sm:pb-24 sm:pt-20">
        <div className="mx-auto max-w-6xl">
          <p className="inline-block rounded-full bg-white px-3 py-1 text-sm font-semibold text-clay">
            AI phone receptionist for {site.area}
          </p>
          <h1 className="mt-5 max-w-3xl text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl">
            Never miss a customer again, <span className="text-teal-brand">in any language</span>
          </h1>
          <p className="mt-5 max-w-2xl text-lg text-ink-soft sm:text-xl">
            When you can’t pick up, BoloLine answers in your caller’s language, answers questions about your hours, menu
            and prices, takes orders and bookings, and texts you every message.
          </p>
          <div className="mt-8 flex flex-col items-start gap-4 sm:flex-row sm:items-center">
            <DemoCallButton />
            <Link href="#waitlist" className="px-2 py-3 text-lg font-semibold text-teal-deep underline underline-offset-4">
              Join the waitlist
            </Link>
          </div>
          <p className="mt-4 text-sm text-ink-soft">
            The demo plays <strong>Spice Garden</strong>, a sample restaurant in Sugar Land.
          </p>
        </div>
      </section>

      {/* Six languages */}
      <Section eyebrow="Six languages" title="We speak your customers’ language">
        <LanguageLines />
      </Section>

      {/* Why it matters */}
      <section className="bg-ink px-4 py-14 text-cream sm:py-16">
        <div className="mx-auto grid max-w-6xl gap-8 sm:grid-cols-2">
          {site.stats.map((s) => (
            <figure key={s.value}>
              <p className="text-5xl font-extrabold text-marigold sm:text-6xl">{s.value}</p>
              <blockquote className="mt-2 text-lg text-cream/90">{s.text}</blockquote>
              <figcaption className="mt-1 text-sm text-cream/75">Source: {s.source}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* Benefits */}
      <Section eyebrow="Why BoloLine" title="A receptionist that never takes a day off">
        <ul className="grid gap-4 sm:grid-cols-3">
          {BENEFITS.map((b) => (
            <li key={b.title} className="rounded-2xl border border-ink/10 bg-white p-6">
              <h3 className="text-xl font-bold">{b.title}</h3>
              <p className="mt-2 text-ink-soft">{b.body}</p>
            </li>
          ))}
        </ul>
      </Section>

      {/* Hear it */}
      <Section
        id="hear-it"
        eyebrow="Hear it"
        title="Listen to BoloLine in all six languages"
        intro={<p>Short clips from real calls to our demo line.</p>}
        className="bg-sand"
      >
        <HearIt />
      </Section>

      {/* How it works */}
      <Section eyebrow="How it works" title="Set up in one visit. Working the same day.">
        <HowItWorksSteps />
        <Link href="/how-it-works" className="mt-6 inline-block font-semibold text-teal-deep underline underline-offset-4">
          See how it works in detail →
        </Link>
      </Section>

      {/* Industries */}
      <Section eyebrow="Built for local businesses" title="Made for the way you work" className="pt-0 sm:pt-0">
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {INDUSTRIES.map((i) => (
            <li key={i.slug}>
              <Link
                href={`/${i.slug}`}
                className="block h-full rounded-2xl border border-ink/10 bg-white p-5 hover:border-teal-brand"
              >
                <h3 className="text-lg font-bold">{i.name}</h3>
                <p className="mt-1 text-sm text-ink-soft">“{i.questions[0]}”</p>
                <span className="mt-3 inline-block text-sm font-semibold text-teal-deep">Learn more →</span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      {/* Pricing teaser */}
      <section className="px-4 pb-14 sm:pb-20">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 rounded-3xl bg-marigold-soft p-6 sm:flex-row sm:items-center sm:justify-between sm:p-10">
          <div>
            <p className="text-sm font-bold uppercase tracking-wider text-clay">Simple pricing</p>
            <p className="mt-2 text-3xl font-extrabold sm:text-4xl">
              ${site.pricing.setupDollars} setup + ${site.pricing.monthlyDollars}/month
            </p>
            <p className="mt-2 text-lg text-ink-soft">
              Founding rate for our first {site.pricing.foundingSpots} businesses. Month-to-month, cancel anytime.
            </p>
          </div>
          <Link
            href="/pricing"
            className="self-start rounded-full bg-ink px-6 py-3 font-bold text-cream hover:bg-ink/90 sm:self-auto"
          >
            See pricing
          </Link>
        </div>
      </section>

      {/* Waitlist */}
      <Section
        id="waitlist"
        eyebrow="Join the waitlist"
        title="Get BoloLine for your business"
        intro={<p>Tell us about your business and we’ll visit to set it up with you, in your language.</p>}
        className="bg-sand"
      >
        <div className="max-w-3xl">
          <WaitlistForm source="home" />
        </div>
      </Section>

      <CtaBand />
    </>
  );
}
