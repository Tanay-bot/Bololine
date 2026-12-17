import { getIndustry, type Industry } from "@/lib/industries";
import { LANGUAGES } from "@/lib/site";
import { CtaBand } from "./CtaBand";
import { DemoCallButton } from "./DemoCallButton";
import { PageHero, Section } from "./Section";

export function IndustryPage({ slug }: { slug: Industry["slug"] }) {
  const ind = getIndustry(slug);
  return (
    <>
      <PageHero eyebrow={`BoloLine for ${ind.name.toLowerCase()}`} title={ind.title} intro={<p>{ind.intro}</p>} />

      <Section>
        <ul className="grid gap-3 sm:grid-cols-3">
          {ind.pains.map((p) => (
            <li key={p} className="rounded-2xl bg-marigold-soft/60 p-5 font-semibold">
              {p}
            </li>
          ))}
        </ul>
      </Section>

      <Section
        eyebrow="Questions it answers"
        title="What your callers ask, answered from your own info"
        intro={<p>BoloLine only answers from the details you give us. If it doesn’t know, it says so and takes a message.</p>}
        className="pt-0 sm:pt-0"
      >
        <ul className="grid gap-3 sm:grid-cols-2">
          {ind.questions.map((q) => (
            <li key={q} className="rounded-2xl border border-ink/10 bg-white px-5 py-4 text-lg">
              “{q}”
            </li>
          ))}
        </ul>
      </Section>

      <Section eyebrow="What it takes down" title="Every request lands in your dashboard and texts you" className="bg-sand">
        <ul className="grid gap-4 sm:grid-cols-3">
          {ind.takes.map((t) => (
            <li key={t.label} className="rounded-2xl bg-white p-5">
              <h3 className="text-lg font-bold">{t.label}</h3>
              <p className="mt-1 text-ink-soft">{t.detail}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section
        eyebrow="A sample call"
        title={`A call in ${ind.sample.language}`}
        intro={
          <p>
            An example call to {ind.sample.business}. The caller’s first line is shown as spoken; the rest is shown in
            English.
          </p>
        }
      >
        <ol className="max-w-2xl space-y-3">
          {ind.sample.lines.map((line, i) => {
            const lang = line.original && LANGUAGES.find((l) => l.code === line.original!.lang);
            return (
              <li key={i} className={`flex ${line.who === "caller" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 ${
                    line.who === "caller" ? "rounded-br-sm bg-teal-brand text-cream" : "rounded-bl-sm bg-white"
                  }`}
                >
                  <p className="text-xs font-bold uppercase tracking-wide">
                    {line.who === "caller" ? "Caller" : "BoloLine"}
                  </p>
                  {line.original && lang && (
                    <p lang={lang.code} dir={lang.dir} className="mt-1 text-lg font-semibold">
                      {line.original.text}
                    </p>
                  )}
                  <p className={line.original ? "mt-1 text-sm opacity-95" : "mt-1"}>{line.text}</p>
                </div>
              </li>
            );
          })}
        </ol>
        <p className="mt-6 max-w-2xl rounded-2xl border border-teal-brand/30 bg-teal-brand/5 p-4 text-ink-soft">
          <strong className="text-ink">After the call: </strong>
          {ind.sample.afterCall}
        </p>
        <div className="mt-8">
          <DemoCallButton size="md" />
        </div>
      </Section>

      <CtaBand title={`Ready to stop missing calls at your ${ind.name.toLowerCase().replace(/s$/, "")}?`} />
    </>
  );
}
