import type { Metadata } from "next";
import { CallLog, CallerHears, StepRail, StoryCta, YouGet } from "@/components/story/HowParts";
import { ScrollStory } from "@/components/story/ScrollStory";
import { DEMO_CALLS } from "@/components/ui/call-script";
import p from "@/components/story/parts.module.css";

export const metadata: Metadata = {
  title: "How it works",
  description:
    "We set BoloLine up in person, your missed calls forward to it, it answers in your customer’s language, and you get texts and a monthly report. Follow one call, step by step.",
};

export default function HowItWorksPage() {
  return (
    <>
      <section className={p.hero} aria-labelledby="hiw-title">
        <span className={p.heroGlow} aria-hidden="true" />
        <div className="mx-auto w-full max-w-site px-gutter">
          <div className={p.heroSplit}>
          <div>
          <p className="eyebrow">
            <span className="eyebrow-dot [--dot:var(--color-glow-amber)]" aria-hidden="true" />
            How it works · 4 steps
          </p>
          <h1 id="hiw-title" className="display mt-5 max-w-4xl text-balance text-display-xl text-moon">
            Four steps. <em className="text-voice">We do</em> the hard part.
          </h1>
          <p className="mt-6 max-w-prose text-pretty text-lede text-mist">
            You don’t install anything or change your number. Scroll to follow one call to {DEMO_CALLS[0].business}, our
            demo restaurant, from the setup visit to the owner’s monthly report.
          </p>
          </div>
          <CallLog />
          </div>
          <StepRail />
          <p className="mt-10 text-sm text-haze md:mt-12">
            In a hurry?{" "}
            <a href="#caller-hears" className="link-glow">
              Skip to what callers hear
            </a>
          </p>
        </div>
      </section>

      <ScrollStory skipTo="caller-hears" />
      <CallerHears />
      <YouGet />
      <StoryCta />
    </>
  );
}
