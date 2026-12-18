import type { CSSProperties } from "react";
import { LANGUAGES } from "@/lib/options";
import s from "./home.module.css";

// "We speak your customers' language": the six lines, one per language, on a
// sheet that slides up over the hero. A phone line runs down the left edge;
// as it reaches each jack the line lights up in its language colour (CSS
// scroll-driven, zero JS). Without support, and with reduced motion, all six
// are lit. The dim state is still haze (6.7:1), so every line stays readable.
export function LanguageWall() {
  const [english, ...others] = LANGUAGES;
  const words = english.tagline.replace(/\.$/, "").split(" ");
  const last = words.pop();
  const names = others.map((l) => l.name);
  const list = `${english.name}, ${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;

  return (
    <section className={s.sheet} aria-labelledby="languages-title">
      <div className={`${s.wallGrid} ${s.cv}`} style={{ "--cis": "2000px" } as CSSProperties}>
        <div className={s.wallHead}>
          <p className="eyebrow">
            <span className="eyebrow-dot" aria-hidden="true" />
            Six languages, one line
          </p>
          <h2 id="languages-title" className="display mt-5 text-balance text-display-lg text-moon">
            {words.join(" ")} <em className={s.spectrumText}>{last}.</em>
          </h2>
          <p className="mt-5 max-w-prose text-pretty text-lede text-mist">
            BoloLine answers in {list}. When the caller switches languages, it switches too.
          </p>
          <p className={s.bolo}>
            <span className="accent">Bolo</span>{" "}
            <span lang="hi">बोलो</span> · <span lang="ur" dir="rtl">بولو</span> means “speak” in Hindi and Urdu.
          </p>
        </div>

        <div className={s.wall}>
          <span className={s.trunk} aria-hidden="true" />
          <ol className={s.rows}>
            {LANGUAGES.map((l, i) => (
              <li key={l.code} data-lang={l.code} className={s.row} style={{ "--i": i } as CSSProperties}>
                <span className={s.jack} aria-hidden="true" />
                <span className={s.ghost} aria-hidden="true" lang={l.code} dir={l.dir}>
                  {l.nativeName}
                </span>
                <p className={s.rowMeta}>
                  <span aria-hidden="true">L{i + 1}</span>
                  <span>{l.name}</span>
                  {l.code !== "en" && (
                    <span lang={l.code} dir={l.dir} className={s.rowNative}>
                      {l.nativeName}
                    </span>
                  )}
                </p>
                <p lang={l.code} dir={l.dir} className={s.rowLine}>
                  {l.tagline}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
