import Link from "next/link";
import { INDUSTRIES } from "@/lib/industries";
import { Marquee, questionRows } from "@/components/motion/Marquee";
import { Reveal } from "@/components/motion/Reveal";
import { callFor } from "@/components/ui/call-script";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import s from "./home.module.css";

/**
 * The four industries. The marquee runs the real caller questions; each tile
 * shows the first line of that industry's sample call, as spoken, in its
 * language colour.
 */
export function Industries() {
  return (
    <Section bleed tone="deep" labelledBy="industries-title" className={s.cv}>
      <div className="mx-auto max-w-site px-gutter">
        <SectionHeading
          id="industries-title"
          eyebrow="Built for local businesses"
          title={
            <>
              Same questions. <em>All day.</em> Six languages.
            </>
          }
          lede="Restaurants, salons, auto shops and tutoring centers get the same calls over and over. BoloLine answers them from your own info."
        />
      </div>

      <Marquee rows={questionRows()} className={s.marquee} />

      <div className="mx-auto max-w-site px-gutter">
        <ul className={s.inds}>
          {INDUSTRIES.map((ind, i) => {
            const call = callFor(ind.slug);
            const line = ind.sample.lines.find((l) => l.original);
            return (
              <Reveal as="li" key={ind.slug} delay={(i % 4) as 0 | 1 | 2 | 3}>
                <Link href={`/${ind.slug}`} className={s.ind} data-lang={call.lang}>
                  <span className={s.indTop}>
                    <span className={s.indLang} lang={call.lang} dir={call.dir}>
                      {call.nativeName}
                    </span>
                    <span className={s.indArrow} aria-hidden="true">
                      →
                    </span>
                  </span>
                  <span className={s.indName}>{ind.name}</span>
                  {line?.original && (
                    <span className={s.indQuote}>
                      <span lang={line.original.lang} dir={line.original.lang === "ur" ? "rtl" : undefined} className={s.indOrig}>
                        {line.original.text}
                      </span>
                      <span className={s.indTrans}>“{line.text}”</span>
                    </span>
                  )}
                  <span className={s.indMore}>
                    For {ind.name.toLowerCase()}
                    <span className="sr-only">: see how BoloLine works for you</span>
                  </span>
                </Link>
              </Reveal>
            );
          })}
        </ul>
      </div>
    </Section>
  );
}
