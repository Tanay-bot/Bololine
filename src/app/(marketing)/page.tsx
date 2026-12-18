import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { site } from "@/lib/site";
import { StatFill } from "@/components/motion/StatFill";
import { LiveHero } from "@/components/ui/LiveHero";
import { Benefits } from "@/components/home/Benefits";
import { Closer, PricingTeaser, WaitlistSection } from "@/components/home/Closing";
import { HearIt } from "@/components/home/HearIt";
import { HeroStage } from "@/components/home/HeroStage";
import { HowSteps } from "@/components/home/HowSteps";
import { Industries } from "@/components/home/Industries";
import { LanguageWall } from "@/components/home/LanguageWall";
import { RingBridge } from "@/components/home/RingBridge";
import s from "@/components/home/home.module.css";

export const metadata: Metadata = {
  title: { absolute: `${site.name}: AI phone receptionist in six languages for ${site.area}` },
  description: site.description,
  alternates: { canonical: "/" },
  openGraph: { title: `${site.name}: ${site.tagline}`, description: site.description, url: "/" },
};

const decimals = (v: string) => (v.includes(".") ? v.split(".")[1].replace("%", "").length : 0);

// Home. The opening is one continuous sequence: the live call, then the
// language sheet slides over it, the phone line rings out and goes red, and
// the 78% fill floods the screen. The two pinned stats are kept apart by the
// benefits so they never sit back to back.
export default function HomePage() {
  const [missed, multilingual] = site.stats;
  return (
    <>
      <HeroStage>
        <LiveHero />
      </HeroStage>

      <LanguageWall />
      <RingBridge />

      <div className={s.cv} style={{ "--cis": "240svh" } as CSSProperties}>
        <StatFill
          id="stat-missed"
          axis="y"
          value={parseFloat(missed.value)}
          decimals={decimals(missed.value)}
          title="Why every ring matters"
          text={missed.text}
          source={missed.source}
          tone="missed"
          stamp="Missed call"
        />
      </div>

      <Benefits />

      <div className={s.cv} style={{ "--cis": "240svh" } as CSSProperties}>
        <StatFill
          id="stat-languages"
          axis="x"
          value={parseFloat(multilingual.value)}
          decimals={decimals(multilingual.value)}
          title="Fort Bend speaks"
          text={multilingual.text}
          source={multilingual.source}
          tone="languages"
        />
      </div>

      <HearIt />
      <HowSteps />
      <Industries />
      <PricingTeaser />
      <WaitlistSection />
      <Closer />
    </>
  );
}
