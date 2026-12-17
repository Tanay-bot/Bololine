import type { Metadata } from "next";
import { CtaBand } from "@/components/CtaBand";
import { HowItWorksSteps } from "@/components/HowItWorksSteps";
import { PageHero, Section } from "@/components/Section";

export const metadata: Metadata = {
  title: "How it works",
  description: "We set BoloLine up in person, your missed calls forward to it, it answers in your customer’s language, and you get texts and a monthly report.",
};

export default function HowItWorksPage() {
  return (
    <>
      <PageHero
        eyebrow="How it works"
        title="Four steps, and we do the hard part"
        intro={<p>You don’t install anything or change your number. We come to you, set it up together, and stay on call if you need changes.</p>}
      />
      <Section>
        <div className="max-w-3xl">
          <HowItWorksSteps detail="long" />
        </div>
      </Section>

      <Section eyebrow="On every call" title="What your caller hears" className="bg-sand">
        <ul className="grid max-w-4xl gap-4 sm:grid-cols-2">
          {[
            ["A quick, friendly pickup", "Within two rings, a greeting that names your business, in English, then an offer in your customers’ main other language."],
            ["An honest introduction", "Early in the call it says it is an AI assistant for your business."],
            ["Real answers, never made up", "Hours, address, menu or services, prices and policies, only from what you gave us. If it doesn’t know, it says so and takes a message."],
            ["A short, polite call", "It keeps calls brief. If the caller asks for a person or it’s urgent, it takes a message marked urgent and texts you right away."],
          ].map(([title, body]) => (
            <li key={title} className="rounded-2xl bg-white p-5">
              <h3 className="text-lg font-bold">{title}</h3>
              <p className="mt-1 text-ink-soft">{body}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section eyebrow="After every call" title="What you get">
        <ul className="grid max-w-4xl gap-4 sm:grid-cols-3">
          {[
            ["A text for every request", "Name, number and a one-line English summary for each message, booking or order."],
            ["A dashboard", "Every call with its language, length, outcome, summary and full transcript. Confirm or decline requests with one tap."],
            ["A monthly report", "Calls answered, after-hours calls, missed calls texted back and requests taken, on the first of each month."],
          ].map(([title, body]) => (
            <li key={title} className="rounded-2xl border border-ink/10 bg-white p-5">
              <h3 className="text-lg font-bold">{title}</h3>
              <p className="mt-1 text-ink-soft">{body}</p>
            </li>
          ))}
        </ul>
      </Section>

      <CtaBand />
    </>
  );
}
