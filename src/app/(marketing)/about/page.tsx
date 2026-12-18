import type { Metadata } from "next";
import { BoloMeaning, HowWeWork, LanguageChorus, WhyWeBuilt } from "@/components/story/AboutParts";
import { StoryCta } from "@/components/story/HowParts";
import a from "@/components/story/about.module.css";
import p from "@/components/story/parts.module.css";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "About",
  description:
    "BoloLine is built by a student team from Fort Bend County, Texas, for the family businesses that are too busy to pick up. “Bolo” means “speak” in Hindi and Urdu.",
};

// The team decides which names and photos appear here. Add one entry per
// person who has agreed to be listed (first names are fine), and put photos in
// public/team/ (square, at least 192×192). Nothing renders until this list has
// entries. Never add a student's personal phone number or email: the footer
// already shows the shared team inbox.
//   { name: "First name", role: "What they do", languages: "Hindi, English", photo: "/team/first-name.jpg" }
const TEAM: { name: string; role: string; languages?: string; photo?: string }[] = [];

export default function AboutPage() {
  return (
    <>
      <section className={p.hero} aria-labelledby="about-title">
        <span className={p.heroGlow} aria-hidden="true" />
        <div className={`mx-auto w-full max-w-site px-gutter ${a.heroGrid}`}>
          <div>
            <p className="eyebrow">
              <span className="eyebrow-dot" aria-hidden="true" />
              About us · {site.area}
            </p>
            <h1 id="about-title" className="display mt-5 text-balance text-display-xl text-moon">
              Built in Fort Bend, <em className="text-voice">for</em> Fort Bend.
            </h1>
            <p className="mt-6 max-w-prose text-pretty text-lede text-mist">
              We’re a team of students from {site.area}. We grew up around businesses like yours, and we built BoloLine
              so they never lose a customer just because the phone rang at the wrong time, or in the wrong language.
            </p>
          </div>
          <LanguageChorus />
        </div>
      </section>

      <BoloMeaning />
      <WhyWeBuilt />
      <HowWeWork />

      {TEAM.length > 0 && (
        <Section id="team" labelledBy="team-title">
          <SectionHeading id="team-title" eyebrow="The team" title="Who we are" />
          <ul className={a.team}>
            {TEAM.map((m) => (
              <li key={m.name}>
                {m.photo && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={m.photo} alt="" width={96} height={96} loading="lazy" />
                )}
                <p className="text-lg font-bold text-moon">{m.name}</p>
                <p className="text-mist">{m.role}</p>
                {m.languages && <p className="mt-1 text-sm text-haze">Speaks {m.languages}</p>}
              </li>
            ))}
          </ul>
        </Section>
      )}

      <StoryCta
        title={
          <>
            Let’s answer <em>every</em> call.
          </>
        }
        lede={`We’re setting up our first ${site.pricing.foundingSpots} founding businesses in person. Call the demo line, or tell us about yours.`}
      />
    </>
  );
}
