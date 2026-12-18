import { WaitlistForm } from "@/components/WaitlistForm";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { CallButton } from "@/components/ui/CallButton";
import { PricingTag } from "@/components/ui/PricingTag";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { site } from "@/lib/site";
import { CloserMap } from "./CloserMap";
import s from "./home.module.css";

export function PricingTeaser() {
  return (
    <Section labelledBy="pricing-title" className={s.cv}>
      <div className={s.priceCard}>
        <span className={s.priceSheen} aria-hidden="true" />
        <div className={s.priceGrid}>
          <div>
            <SectionHeading
              id="pricing-title"
              eyebrow="Simple pricing"
              dot="amber"
              title={
                <>
                  One simple price. <em>No surprises.</em>
                </>
              }
            />
            <ul className={s.priceList}>
              <li>Done for you: we set it up in person</li>
              <li>Month-to-month, cancel anytime</li>
              <li>Billed by invoice</li>
            </ul>
          </div>
          <div className={s.priceSide}>
            <PricingTag />
            <div className={s.priceCtas}>
              <Button href="/pricing" size="lg">
                See pricing
              </Button>
              <Button href="#waitlist" variant="ghost">
                Join the waitlist
              </Button>
            </div>
          </div>
        </div>
      </div>
    </Section>
  );
}

const NEXT = [
  "We reach out to set up a time to visit.",
  "We set it up with you at your business, in your language.",
  "Your missed calls start getting answered.",
];

export function WaitlistSection() {
  return (
    <Section id="waitlist" tone="deep" labelledBy="waitlist-title" className={s.cv}>
      <div className={s.wlGrid}>
        <div className={s.wlCopy}>
          <SectionHeading
            id="waitlist-title"
            eyebrow="Join the waitlist"
            title={
              <>
                Get BoloLine for <em>your business.</em>
              </>
            }
            lede="Tell us about your business and we’ll visit to set it up with you, in your language."
          />
          <ol className={s.wlNext}>
            {NEXT.map((t, i) => (
              <li key={t}>
                <span aria-hidden="true">0{i + 1}</span>
                {t}
              </li>
            ))}
          </ol>
          <Badge tone="amber" className="mt-8">
            Founding rate for the first {site.pricing.foundingSpots} businesses
          </Badge>
        </div>
        <div className={s.wlPanel}>
          <WaitlistForm source="home" />
        </div>
      </div>
    </Section>
  );
}

export function Closer() {
  return (
    <section className={`${s.closer} ${s.cv}`} aria-labelledby="closer-title">
      <div className={s.closerMap} aria-hidden="true">
        <CloserMap />
        <span className={s.closerShade} />
      </div>
      <div className={s.closerInner}>
        <p className="eyebrow">
          <span className="eyebrow-dot" aria-hidden="true" />
          {site.cities.join(" · ")}
        </p>
        <h2 id="closer-title" className="display mt-6 text-balance text-display-xl text-moon">
          Your phone is ringing. <em className="text-voice">Let BoloLine get it.</em>
        </h2>
        <p className="mx-auto mt-6 max-w-prose text-lede text-mist">
          Call the demo line and talk to Spice Garden, our sample restaurant, in any of six languages.
        </p>
        <div className="mt-9 flex justify-center">
          <CallButton />
        </div>
        <p className="mt-6 text-sm text-haze">
          <PricingTag variant="inline" />
        </p>
      </div>
    </section>
  );
}
