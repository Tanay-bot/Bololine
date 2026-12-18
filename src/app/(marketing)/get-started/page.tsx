import type { Metadata } from "next";
import { NextSteps } from "@/components/conversion/NextSteps";
import s from "@/components/conversion/conversion.module.css";
import { CallButton } from "@/components/ui/CallButton";
import { PricingTag } from "@/components/ui/PricingTag";
import { WaitlistForm } from "@/components/WaitlistForm";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Get started",
  description: `Join the ${site.name} waitlist or request an in-person demo at your business in ${site.area}. Founding rate for the first ${site.pricing.foundingSpots} businesses.`,
};

export default function GetStartedPage() {
  return (
    <section aria-labelledby="gs-title" className={`${s.gsHero} relative isolate`}>
      <div aria-hidden="true" className={s.gsBackdrop}>
        <span className="dot-grid absolute inset-0" />
      </div>
      <div className="mx-auto w-full max-w-site px-gutter">
        <div className="max-w-3xl">
          <p className="eyebrow">
            <span className="eyebrow-dot" aria-hidden="true" />
            Waitlist · in-person demo
          </p>
          <h1 id="gs-title" className="display text-display-xl mt-5 text-balance text-moon">
            Let’s get your phone <em className="text-voice">answered.</em>
          </h1>
          <p className="mt-5 max-w-prose text-pretty text-lede text-mist">
            Tell us about your business. We’ll call to set up a visit, show you {site.name} in person and answer your
            questions. No payment needed.
          </p>
        </div>

        <div className="mt-10 grid items-start gap-10 lg:mt-14 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:gap-12">
          <WaitlistForm source="get-started" />

          <aside className="grid gap-6 lg:sticky lg:top-[calc(var(--header-h)+24px)]" aria-label="More about getting started">
            <div className={s.hearCard}>
              <p className="kicker">Want to hear it first?</p>
              <h2 id="gs-demo" className="display text-display-sm mt-2 text-moon">
                Call our demo restaurant, <em>Spice Garden</em>.
              </h2>
              <p className="mt-2 text-[15px] text-mist">Try it in your language, the way your customers would.</p>
              <div className="mt-5">
                <CallButton size="md" tone="quiet" />
              </div>
            </div>
            <NextSteps headingId="gs-next" />
            <p className={s.gsPrice}>
              <PricingTag variant="inline" />
            </p>
          </aside>
        </div>
      </div>
    </section>
  );
}
