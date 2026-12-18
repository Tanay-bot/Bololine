import Link from "next/link";
import { site } from "@/lib/site";
import { ScriptMorph } from "@/components/motion/ScriptMorph";
import { CallButton } from "./CallButton";
import { HeroCall, HeroMap, HeroSync } from "./LiveHeroSync";
import s from "./LiveHero.module.css";

/**
 * The signature hero. Fort Bend at night behind glass; the headline with
 * "in any language" morphing through six scripts; the live call card playing
 * the four demo calls; and the map in sync: each call arcs into its shop,
 * rings amber, goes red when nobody picks up, and lights up in the caller's
 * language when BoloLine answers.
 *
 * Drop it in as the first thing in <main>. It renders its own <h1>.
 * The h1 and lede are plain server HTML (the LCP paints without JS).
 */
export function LiveHero({ id = "hero-title" }: { id?: string }) {
  const [, english] = site.tagline.split(/,\s*(?=in any language)/);
  const lead = site.tagline.slice(0, site.tagline.length - (english?.length ?? 0)).trim();
  return (
    <HeroSync>
      <section className={s.hero} aria-labelledby={id}>
        <div className={s.backdrop} aria-hidden="true">
          <HeroMap className={s.map} />
          <span className={s.shade} />
        </div>

        <div className={s.grid}>
          <div className={s.copy}>
            <p className={`eyebrow ${s.eyebrow}`}>
              <span className="eyebrow-dot" aria-hidden="true" />
              AI receptionist · {site.area.replace(", Texas", ", TX")}
            </p>
            <h1 id={id} className={s.h1}>
              <span className={s.lead}>{lead}</span>
              <ScriptMorph label={english ?? "in any language"} className={s.morph} />
            </h1>
          </div>

          <div className={s.stage}>
            <HeroCall />
            <p className={s.note}>
              Illustrated calls from our demo scripts. The demo plays <strong>Spice Garden</strong>, a sample restaurant in
              Sugar Land.
            </p>
          </div>

          <div className={s.action}>
            <p className={s.lede}>
              When you can’t pick up, BoloLine answers in your caller’s language, answers questions from your own hours,
              menu and prices, takes booking and pickup order requests, and{" "}
              <span className={s.ledeHot}>texts you every message.</span>
            </p>
            <div className={s.ctas}>
              <CallButton id="demo" />
              <Link href="/get-started" className="link-glow py-2">
                Join the waitlist
              </Link>
            </div>
          </div>
        </div>
      </section>
    </HeroSync>
  );
}
