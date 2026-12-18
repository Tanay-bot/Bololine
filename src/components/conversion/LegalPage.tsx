import type { ReactNode } from "react";
import s from "./conversion.module.css";

export type LegalSection = { id: string; title: string; body: ReactNode };

/** The prominent draft notice. Keep it until an adult has reviewed the page. */
export function DraftStamp() {
  return (
    <div role="note" className={s.draft}>
      <span className={s.draftStamp} aria-hidden="true">
        Draft
      </span>
      <p>
        <strong>Draft, to be reviewed by an adult.</strong> This placeholder is not final and is not legal advice.
      </p>
    </div>
  );
}

/**
 * A plain-language policy page: title, draft notice, three at-a-glance
 * points, then numbered sections with a contents list (sticky on desktop).
 */
export function LegalPage({
  eyebrow,
  title,
  intro,
  glance,
  sections,
}: {
  eyebrow: string;
  title: ReactNode;
  intro: ReactNode;
  glance: { title: string; body: string }[];
  sections: LegalSection[];
}) {
  return (
    <>
      <section aria-labelledby="legal-title" className={`${s.legalHero} relative isolate`}>
        <div className="mx-auto w-full max-w-site px-gutter">
          <p className="eyebrow">
            <span className="eyebrow-dot [--dot:var(--color-glow-amber)]" aria-hidden="true" />
            {eyebrow}
          </p>
          <h1 id="legal-title" className="display text-display-xl mt-5 max-w-4xl text-balance text-moon">
            {title}
          </h1>
          <p className="mt-5 max-w-prose text-pretty text-lede text-mist">{intro}</p>
          <div className="mt-10 max-w-4xl">
            <DraftStamp />
          </div>
        </div>
      </section>

      <section aria-labelledby="glance-title" className="pb-[calc(var(--spacing-section)/2)]">
        <div className="mx-auto w-full max-w-site px-gutter">
          <h2 id="glance-title" className="kicker">
            At a glance
          </h2>
          <ul className={s.glance}>
            {glance.map((g, i) => (
              <li key={g.title} className={s.glanceItem}>
                <span className={s.glanceNum} aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <strong className="block text-[17px] text-moon">{g.title}</strong>
                <span className="mt-1 block text-[15px] text-mist">{g.body}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div className="border-y border-white/[0.05] bg-night-900 py-section">
        <div className="mx-auto grid w-full max-w-site gap-10 px-gutter lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-16">
          <nav aria-label="On this page" className={s.toc}>
            <p className="kicker">On this page</p>
            <ol>
              {sections.map((sec, i) => (
                <li key={sec.id}>
                  <a href={`#${sec.id}`}>
                    <span aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
                    {sec.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
          <div className={s.prose}>
            {sections.map((sec, i) => (
              <section key={sec.id} id={sec.id} aria-labelledby={`${sec.id}-h`} className={s.clause}>
                <h2 id={`${sec.id}-h`}>
                  <span className={s.clauseNum} aria-hidden="true">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  {sec.title}
                </h2>
                {sec.body}
              </section>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
