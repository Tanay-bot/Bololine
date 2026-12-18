"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { CallCard, type CallFrameEvent } from "@/components/ui/CallCard";
import { callFor } from "@/components/ui/call-script";
import type { Phase } from "@/components/ui/call-timeline";
import { OwnerNotification } from "@/components/ui/OwnerNotification";
import { PhoneFrame } from "@/components/ui/PhoneFrame";
import { SceneShell } from "./SceneShell";
import type { Slug } from "./config";
import s from "./industry.module.css";

type State = { phase: Phase; detected: boolean; notify: boolean };

/**
 * The signature piece: one industry's sample call played across three
 * screens at once. Left, the business (the illustration's phone rings,
 * goes red when nobody can pick up, then BoloLine's line lifts out of it).
 * Middle, the CallCard. Right, the owner's phone, where the text lands,
 * then what happens after the call. A step rail underneath tracks it.
 */
export function CallStage({
  slug,
  scene,
  afterCall,
}: {
  slug: Slug;
  /** The industry illustration (server-rendered SVG). */
  scene: ReactNode;
  afterCall: string;
}) {
  const calls = useMemo(() => [callFor(slug)], [slug]);
  const call = calls[0];
  const [st, setSt] = useState<State>({ phase: "ring", detected: false, notify: false });
  // The illustration is decoration: mount it only as the stage nears the
  // viewport, so it costs nothing during the page's first load.
  const root = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: "900px 0px" },
    );
    io.observe(root.current!);
    return () => io.disconnect();
  }, []);

  const onFrame = useCallback(({ frame }: CallFrameEvent) => {
    const next: State = { phase: frame.phase, detected: frame.detected, notify: frame.notify && !frame.outro };
    setSt((prev) => (prev.phase === next.phase && prev.detected === next.detected && prev.notify === next.notify ? prev : next));
  }, []);

  const live = st.phase === "live" || st.phase === "ended";
  const step = st.notify ? 5 : st.phase === "ended" ? 4 : live && st.detected ? 3 : live ? 2 : st.phase === "missed" ? 1 : 0;
  const steps = [
    "The phone rings",
    "Nobody can pick up",
    "BoloLine answers",
    `It hears ${call.langName}`,
    "Request taken",
    "Owner gets a text",
  ];
  const status = ["Phone ringing…", "Nobody can pick up", "BoloLine picked up", `Speaking ${call.langName}`, "Request taken", "Back to work"][step];

  return (
    <div ref={root} className={s.stage} data-lang={call.lang}>
      <div className={s.stageGrid}>
        {/* Desktop: light runs scene → call while BoloLine is on the line, then call → owner when the text goes out */}
        <span key={`a-${st.phase}`} className={`${s.wire} ${s.wireA}`} data-on={live || undefined} aria-hidden="true" />
        <span key={`b-${st.notify}`} className={`${s.wire} ${s.wireB}`} data-on={st.notify || undefined} aria-hidden="true" />
        {/* The business */}
        <div className={s.stageScene} data-phase={st.phase}>
          <SceneShell phase={st.phase} className={s.stageSceneArt}>
            {near && scene}
          </SceneShell>
          <div className={s.stageSceneCap} aria-hidden="true">
            <span className={s.capClock}>
              {call.clock} · {call.business}
            </span>
            <span className={s.capStatus} data-step={step}>
              <i />
              {status}
            </span>
          </div>
          <span className={s.illo}>Illustration</span>
        </div>

        {/* The call. On phones the owner's text drops onto the card itself (CallCard's own
            notification); on wide screens it lands on the owner's phone to the right. */}
        <div className={s.stageCall}>
          <CallCard calls={calls} onFrame={onFrame} />
        </div>

        {/* The owner */}
        <div className={s.stageOwner}>
          <div className={s.peek} aria-hidden="true">
            <PhoneFrame lockscreen time={call.clock.replace(/\s?[AP]M$/, "")} date="Owner’s phone" className={s.peekPhone}>
              <OwnerNotification
                show={st.notify}
                title={call.notice.title}
                detail={call.notice.detail}
                meta={
                  <>
                    {call.business} · caller spoke {call.langName}
                  </>
                }
              />
              <div className={s.peekWait} data-hide={st.notify || undefined}>
                <span />
                Waiting for a call…
              </div>
            </PhoneFrame>
          </div>
          <div className={s.after} data-show={st.notify || undefined}>
            <p className="kicker">After the call</p>
            <p className={s.afterText}>{afterCall}</p>
          </div>
        </div>
      </div>

      <ol className={s.rail} aria-label="What happens on the call">
        {steps.map((label, i) => (
          <li key={i} data-done={i < step || undefined} data-now={i === step || undefined}>
            <span className={s.railDot} aria-hidden="true" />
            <span className={s.railNum} aria-hidden="true">
              {String(i + 1).padStart(2, "0")}
            </span>
            <span className={s.railLabel}>{label}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
