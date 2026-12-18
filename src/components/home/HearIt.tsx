import type { CSSProperties } from "react";
import { LANGUAGES } from "@/lib/options";
import { Badge } from "@/components/ui/Badge";
import { LANG_HEX } from "@/components/ui/languages";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { SAMPLES } from "./samples";
import { SamplePlayer } from "./SamplePlayer";
import s from "./home.module.css";

// Six strands, one per language, for the stage. A smooth, deterministic
// squiggle (no randomness during render). They drift with scroll, not time.
function strand(i: number) {
  const pts: string[] = [];
  const amp = 14 + (i % 3) * 7;
  const k = 1 + (i % 2) * 0.5;
  for (let x = 0; x <= 1200; x += 20) {
    const y = 60 + Math.sin((x / 1200) * Math.PI * 4 * k + i * 1.1) * amp * Math.sin((x / 1200) * Math.PI * 2 + i * 0.4);
    pts.push(`${x},${y.toFixed(1)}`);
  }
  return `M${pts.join(" L")}`;
}

/**
 * "Hear it": a six-track library, one short clip per language. Tracks with a
 * file in SAMPLES (./samples.ts) get a real player with a synced transcript;
 * the rest show the "coming in January" state. Nothing here fakes audio.
 */
export function HearIt() {
  const ready = LANGUAGES.filter((l) => SAMPLES[l.code]).length;
  return (
    <Section id="hear-it" tone="glow" lang="es" labelledBy="hear-title" className={s.cv}>
      <div className={s.hearGrid}>
        <div>
          <SectionHeading
            id="hear-title"
            eyebrow="Hear it"
            dot="es"
            title={
              <>
                Hear BoloLine in <em>all six.</em>
              </>
            }
            lede="Short clips from real calls to our demo line, one in each language, so you can hear exactly what your callers will hear."
          />
          <div className={s.stage} aria-hidden="true">
            <svg viewBox="0 0 1200 120" preserveAspectRatio="none" className={s.strands}>
              {LANGUAGES.map((l, i) => (
                <path key={l.code} d={strand(i)} stroke={LANG_HEX[l.code]} className={s.strand} style={{ "--i": i } as CSSProperties} />
              ))}
            </svg>
            <span className={s.stageFlat} />
          </div>
        </div>

        <div className={s.library}>
          <div className={s.libraryHead}>
            <p className="kicker">Sample library · {LANGUAGES.length} tracks</p>
            {ready < LANGUAGES.length && <Badge tone="amber">Recording in January</Badge>}
          </div>
          <ol className={s.tracks}>
            {LANGUAGES.map((l, i) => {
              const sample = SAMPLES[l.code];
              return (
                <li key={l.code} data-lang={l.code} className={`${s.track} ${sample ? s.trackLive : ""}`}>
                  <span className={s.trackNo} aria-hidden="true">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className={s.trackName}>
                    <span lang={l.code} dir={l.dir} className={s.trackNative}>
                      {l.nativeName}
                    </span>
                    {l.code !== "en" && <span className={s.trackEn}>{l.name}</span>}
                  </span>
                  {sample ? (
                    <SamplePlayer code={l.code} name={l.name} src={sample.src} lines={sample.lines} />
                  ) : (
                    <span className={s.soon}>
                      <span className={s.soonLine} aria-hidden="true" />
                      <span className={s.soonText} aria-hidden="true">
                        Coming in January
                      </span>
                      <span className="sr-only">{l.name} sample recording coming in January</span>
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
          {ready < LANGUAGES.length && (
            <p className={s.libraryNote}>
              Sample recordings are coming in January, cut from real calls to our demo line.
            </p>
          )}
        </div>
      </div>
    </Section>
  );
}
