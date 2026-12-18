import type { ReactNode } from "react";
import { SCENES } from "./Scenes";
import { STEPS } from "./steps";
import { StoryDriver } from "./StoryDriver";
import s from "./story.module.css";

const pad = (n: number) => String(n).padStart(2, "0");

/** The illustrated square every scene plays in: glows, HUD, sweep. */
function Canvas({ step, clock, live = false, children }: { step: number; clock: string; live?: boolean; children: ReactNode }) {
  return (
    <div className={s.canvas} data-canvas={live ? "" : undefined} data-step={step}>
      {[1, 2, 3, 4].map((g) => (
        <span key={g} className={s.glow} data-g={g} aria-hidden="true" />
      ))}
      <p className={s.hud} aria-hidden="true">
        <span className={s.hudRec} />
        <span>
          Scene <b data-hud-num={live ? "" : undefined}>{pad(step)}</b>/04
        </span>
        <span data-hud-clock={live ? "" : undefined}>{clock}</span>
        <span className={s.hudTag}>Illustration</span>
      </p>
      {children}
      <span className={s.sweep} aria-hidden="true" />
    </div>
  );
}

/**
 * The /how-it-works signature piece: one call to Spice Garden, followed
 * through the four steps. Server-rendered; StoryDriver only flips attributes.
 * The step text is real content (h3s in an ordered list). The stage is a
 * decorative mirror of it, with a real nav to jump between steps or skip.
 */
export function ScrollStory({ skipTo }: { skipTo: string }) {
  const rootId = "story";
  return (
    <section id={rootId} aria-labelledby="story-title" className={s.story}>
      <h2 id="story-title" className="sr-only">
        The four steps, following one call
      </h2>
      <div className={s.layout}>
        <div className={`${s.stage} ${s.live}`} data-stage="" data-paused="">
          <div className={s.canvasWrap}>
            <Canvas step={1} clock={STEPS[0].clock} live>
              {SCENES.map((Scene, i) => (
                <Scene key={i} on={i === 0} />
              ))}
            </Canvas>
          </div>
          <nav aria-label="Jump to a step" className={s.nav}>
            <span className={s.progress} aria-hidden="true" />
            <ol>
              {STEPS.map((st) => (
                <li key={st.id}>
                  <a href={`#${st.id}`} data-n={st.n} aria-current={st.n === 1 ? "step" : undefined}>
                    <span aria-hidden="true">{pad(st.n)}</span>
                    {st.short}
                  </a>
                </li>
              ))}
            </ol>
            <a href={`#${skipTo}`} className={s.skip}>
              Skip ↓
            </a>
          </nav>
        </div>

        <ol className={s.steps}>
          {STEPS.map((st, i) => {
            const Scene = SCENES[i];
            return (
              <li
                key={st.id}
                id={st.id}
                className={s.step}
                data-step-article=""
                data-n={st.n}
                data-clock={st.clock}
                data-active={st.n === 1 ? "" : undefined}
                aria-labelledby={`${st.id}-title`}
              >
                <p className={s.stepNum}>
                  <b aria-hidden="true">{pad(st.n)}</b>
                  <span>
                    Step {st.n} of 4 · {st.kicker}
                  </span>
                </p>
                <h3 id={`${st.id}-title`} className={s.stepTitle}>
                  {st.title}
                </h3>
                <p className={s.stepBody}>{st.body}</p>
                <ul className={s.facts}>
                  {st.facts.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
                <figure className={s.figure}>
                  <Canvas step={st.n} clock={st.clock}>
                    <Scene on />
                  </Canvas>
                  <figcaption>Illustration of step {st.n}.</figcaption>
                </figure>
              </li>
            );
          })}
        </ol>
      </div>
      <StoryDriver rootId={rootId} />
    </section>
  );
}
