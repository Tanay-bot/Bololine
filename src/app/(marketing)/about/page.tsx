import type { Metadata } from "next";
import { CtaBand } from "@/components/CtaBand";
import { PageHero, Section } from "@/components/Section";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "About",
  description: "BoloLine is built by a student team from Fort Bend County, Texas.",
};

// The team decides which names and photos appear here. Add one entry per
// person who has agreed to be listed (first names are fine), and put photos in
// public/team/. Nothing renders until this list has entries.
const TEAM: { name: string; role: string; languages?: string; photo?: string }[] = [];

export default function AboutPage() {
  return (
    <>
      <PageHero
        eyebrow="About us"
        title="Built in Fort Bend, for Fort Bend"
        intro={
          <p>
            We’re a team of students from {site.area}. We grew up around businesses like yours, and we built BoloLine
            so they never lose a customer just because the phone rang at the wrong time, or in the wrong language.
          </p>
        }
      />
      <Section>
        <div className="grid max-w-5xl gap-8 lg:grid-cols-2">
          <div className="space-y-4 text-lg text-ink-soft">
            <h2 className="text-2xl font-extrabold text-ink">Why we built it</h2>
            <p>
              Fort Bend County is one of the most diverse places in the country, and more than 4 in 10 residents speak a
              language other than English at home. Many of our favorite restaurants, salons, auto shops and tutoring
              centers are run by families who are busy doing the actual work, and can’t always pick up.
            </p>
            <p>
              When a call goes unanswered, most people don’t leave a voicemail. They call the next place. We wanted a
              receptionist that picks up every time and speaks the caller’s language.
            </p>
          </div>
          <div className="space-y-4 text-lg text-ink-soft">
            <h2 className="text-2xl font-extrabold text-ink">How we work</h2>
            <p>
              We set up every business in person, in the owner’s language, and tune BoloLine to its own menu or
              services. If something needs changing, you tell us and we fix it.
            </p>
            <p>
              <span lang="hi">“Bolo”</span> means “speak” in Hindi and Urdu. That’s the whole idea: your customers
              speak, and someone always answers.
            </p>
          </div>
        </div>
      </Section>

      {TEAM.length > 0 && (
        <Section eyebrow="The team" title="Who we are" className="bg-sand">
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {TEAM.map((m) => (
              <li key={m.name} className="rounded-2xl bg-white p-5">
                {m.photo && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={m.photo} alt="" width={96} height={96} loading="lazy" className="mb-3 h-24 w-24 rounded-full object-cover" />
                )}
                <p className="text-lg font-bold">{m.name}</p>
                <p className="text-ink-soft">{m.role}</p>
                {m.languages && <p className="mt-1 text-sm text-ink-soft">Speaks {m.languages}</p>}
              </li>
            ))}
          </ul>
        </Section>
      )}

      <CtaBand />
    </>
  );
}
