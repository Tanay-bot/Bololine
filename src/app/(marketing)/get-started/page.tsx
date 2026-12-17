import type { Metadata } from "next";
import { DemoCallButton } from "@/components/DemoCallButton";
import { PageHero, Section } from "@/components/Section";
import { WaitlistForm } from "@/components/WaitlistForm";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Get started",
  description: "Join the BoloLine waitlist or request an in-person demo at your business.",
};

export default function GetStartedPage() {
  return (
    <>
      <PageHero
        eyebrow="Get started"
        title="Join the waitlist or book a demo"
        intro={
          <p>
            Tell us about your business. We’ll call to set up a visit, show you BoloLine in person and answer your
            questions. Only {site.pricing.foundingSpots} founding spots.
          </p>
        }
      />
      <Section>
        <div className="grid gap-10 lg:grid-cols-[1.6fr_1fr]">
          <WaitlistForm source="get-started" />
          <aside className="space-y-6">
            <div className="rounded-3xl bg-sand p-6">
              <h2 className="text-xl font-extrabold">Want to hear it first?</h2>
              <p className="mt-2 text-ink-soft">Call our demo restaurant, Spice Garden, and try it in your language.</p>
              <div className="mt-4">
                <DemoCallButton size="md" />
              </div>
            </div>
            <div className="rounded-3xl border border-ink/10 bg-white p-6">
              <h2 className="text-xl font-extrabold">What happens next</h2>
              <ol className="mt-3 list-decimal space-y-2 pl-5 text-ink-soft">
                <li>We call or text you to pick a time.</li>
                <li>We visit and show you a live demo.</li>
                <li>If you like it, we set it up that day.</li>
              </ol>
            </div>
          </aside>
        </div>
      </Section>
    </>
  );
}
