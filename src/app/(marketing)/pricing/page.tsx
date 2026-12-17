import type { Metadata } from "next";
import Link from "next/link";
import { CtaBand } from "@/components/CtaBand";
import { PageHero, Section } from "@/components/Section";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Pricing",
  description: `$${site.pricing.setupDollars} setup plus $${site.pricing.monthlyDollars} a month. Founding rate for the first ${site.pricing.foundingSpots} businesses. Month-to-month, cancel anytime.`,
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

export default function PricingPage() {
  const { setupDollars, monthlyDollars, foundingSpots } = site.pricing;
  return (
    <>
      <PageHero eyebrow="Pricing" title="One simple plan" intro={<p>No contracts, no per-call fees, no surprises.</p>} />
      <Section>
        <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
          <div className="rounded-3xl border-2 border-teal-brand bg-white p-6 sm:p-8">
            <p className="inline-block rounded-full bg-marigold-soft px-3 py-1 text-sm font-bold text-clay">
              Founding rate for the first {foundingSpots} businesses
            </p>
            <p className="mt-5 text-5xl font-extrabold">
              ${monthlyDollars}
              <span className="text-xl font-semibold text-ink-soft">/month</span>
            </p>
            <p className="mt-2 text-xl font-semibold">+ ${setupDollars} one-time setup</p>
            <ul className="mt-6 space-y-2 text-ink-soft">
              <li>✓ Month-to-month</li>
              <li>✓ Cancel anytime</li>
              <li>✓ Billed by invoice, no card needed on this site</li>
            </ul>
            <Link
              href="/get-started"
              className="mt-8 block rounded-full bg-teal-brand px-6 py-4 text-center text-lg font-bold text-cream hover:bg-teal-deep"
            >
              Claim a founding spot
            </Link>
          </div>
          <div>
            <h2 className="text-2xl font-extrabold">Everything included</h2>
            <ul className="mt-4 grid gap-3">
              {INCLUDED.map((item) => (
                <li key={item} className="flex gap-3 rounded-xl bg-white px-4 py-3">
                  <span className="font-bold text-teal-brand" aria-hidden="true">
                    ✓
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Section>
      <CtaBand title="Not sure yet? Call the demo first." />
    </>
  );
}
