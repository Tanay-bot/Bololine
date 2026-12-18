import { site } from "@/lib/site";
import { Stamp } from "@/concepts/c/DemoTicket";
import { Hero } from "@/concepts/c/Hero";
import { ScrollDriver } from "@/concepts/c/ScrollDriver";
import { CallPoster, Does, Finale, LanguageWall, QuestionWall } from "@/concepts/c/Sections";
import { StatPin } from "@/concepts/c/StatPin";

export default function ConceptC() {
  const [calls, langs] = site.stats;
  return (
    <>
      <a href="#kc-main" className="kc-skip">
        Skip to content
      </a>
      <main id="kc-main">
        <Hero />
        <StatPin
          id="kc-s1"
          index="§02"
          label="The missed call"
          value={78}
          decimals={0}
          text={calls.text}
          source={calls.source}
          axis="y"
          extra={
            <p className="kc-missed" aria-hidden="true">
              Missed call
            </p>
          }
        />
        <StatPin
          id="kc-s2"
          index="§03"
          label="Fort Bend speaks"
          value={41.3}
          decimals={1}
          text={langs.text}
          source={langs.source}
          axis="x"
        />
        <LanguageWall />
        <QuestionWall />
        <Does />
        <CallPoster />
        <Finale />
      </main>
      <Stamp />
      <ScrollDriver />
    </>
  );
}
