"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { LanguageCode } from "@/lib/options";
import { Waveform, type WaveHandle } from "@/components/motion/Waveform";
import { DEMO_CALLS, type DemoCall } from "./call-script";
import { finalFrame, frameAt, frameKey, planAll, tokenize, type Frame } from "./call-timeline";
import { LANG_HEX } from "./languages";
import { LanguageChip } from "./LanguageChip";
import { OwnerNotification } from "./OwnerNotification";
import { Switchboard } from "./Switchboard";
import { TranscriptBubble } from "./TranscriptBubble";
import s from "./CallCard.module.css";

export type CallFrameEvent = {
  frame: Frame;
  call: DemoCall;
  /** The language BoloLine is speaking right now ("en" until it detects the caller's). */
  lang: LanguageCode;
  /** Unique per call per loop: use it as the NightMap focus key. */
  key: string;
};

function mmss(sec: number) {
  return `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;
}

/**
 * The live call (from Wave 1 concept A): the phone rings, nobody can pick up,
 * BoloLine answers, the waveform talks, the transcript types itself, the
 * caller's language is detected and the whole card switches to that
 * language's colour, then the owner's notification drops in.
 *
 *   <CallCard />                              loops the four demo calls
 *   <CallCard calls={[callFor("salons")]} />  one industry's call, looped
 *   <CallCard onFrame={…} />                  sync something (LiveHero syncs the NightMap)
 *   <CallCard still />                        the finished still frame
 *
 * Pauses off screen and in hidden tabs. Reduced motion shows the finished
 * first call. Screen readers get the first call as a plain transcript.
 */
export function CallCard({
  calls = DEMO_CALLS,
  onFrame,
  still = false,
  notification = true,
  className = "",
}: {
  calls?: DemoCall[];
  onFrame?: (e: CallFrameEvent) => void;
  still?: boolean;
  /** Show the owner's lock-screen notification at the end of each call. */
  notification?: boolean;
  className?: string;
}) {
  const plan = useMemo(() => planAll(calls), [calls]);
  const [frame, setFrame] = useState<Frame>(() => frameAt(calls, plan, 0));
  const [isStill, setStill] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const wave = useRef<WaveHandle>(null);
  const cb = useRef(onFrame);
  useEffect(() => {
    cb.current = onFrame;
  });

  useEffect(() => {
    const emit = (f: Frame) => {
      const c = calls[f.call];
      const live = f.phase === "live" || f.phase === "ended";
      cb.current?.({ frame: f, call: c, lang: live && f.detected ? c.lang : "en", key: `${f.cycle}-${f.call}` });
    };
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const pinned = /bl-t=(\d+)/.exec(window.location.hash);
    if (still || reduce || pinned) {
      const f = pinned ? frameAt(calls, plan, Number(pinned[1])) : finalFrame(calls, plan);
      const c = calls[f.call];
      // The still frame depends on the user's motion setting, which only the
      // browser knows, so it is chosen here rather than during render.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFrame(f);
      setStill(true);
      emit(f);
      requestAnimationFrame(() =>
        wave.current?.draw(2400, { speaking: true, live: true, color: f.detected ? LANG_HEX[c.lang] : undefined }, true),
      );
      return;
    }

    let virtual = 0;
    let last = performance.now();
    const startAt = last + 450;
    let raf = 0;
    let running = false;
    let key = "";

    const loop = (now: number) => {
      const dt = Math.min(now - last, 80);
      last = now;
      if (now > startAt) virtual += dt;
      const f = frameAt(calls, plan, virtual);
      const k = frameKey(f);
      if (k !== key) {
        key = k;
        setFrame(f);
        emit(f);
      }
      const c = calls[f.call];
      wave.current?.draw(now, {
        speaking: f.speaking,
        live: f.phase === "live" || f.phase === "ended",
        alarm: f.phase === "missed",
        color: f.detected ? LANG_HEX[c.lang] : undefined,
      });
      raf = requestAnimationFrame(loop);
    };
    const setRun = (on: boolean) => {
      if (on === running) return;
      running = on;
      if (on) {
        last = performance.now();
        raf = requestAnimationFrame(loop);
      } else cancelAnimationFrame(raf);
    };
    let onScreen = false;
    const io = new IntersectionObserver(
      ([e]) => {
        onScreen = e.isIntersecting;
        setRun(onScreen && !document.hidden);
      },
      { threshold: 0 },
    );
    io.observe(root.current!);
    const onVis = () => setRun(onScreen && !document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      cancelAnimationFrame(raf);
    };
  }, [calls, plan, still]);

  const call = calls[frame.call];
  const detectedBeat = call.beats.findIndex((b) => b.lang);
  const live = frame.phase === "live" || frame.phase === "ended";
  const voiceLang: LanguageCode | undefined = live && frame.detected ? call.lang : undefined;
  const first = calls[0];

  return (
    <div ref={root} className={`${s.wrap} ${className}`} data-phase={frame.phase} data-still={isStill || undefined}>
      {/* Screen readers get the first call as stable text. */}
      <div className="sr-only">
        <p>
          Example call to {first.business}, {first.place}, at {first.clock}. The owner can’t pick up, so BoloLine answers.
        </p>
        <ol>
          {first.beats.map((b, i) => (
            <li key={i}>
              {b.who === "agent" ? "BoloLine" : "Caller"}:{" "}
              {b.lang ? (
                <>
                  <span lang={b.lang} dir={b.lang === "ur" ? "rtl" : undefined}>
                    {b.text}
                  </span>{" "}
                  ({b.translation})
                </>
              ) : (
                b.text
              )}
            </li>
          ))}
        </ol>
        <p>
          Then the owner gets a text: {first.notice.title}. {first.notice.detail}.
        </p>
      </div>

      <div className={s.aura} data-lang={voiceLang} aria-hidden="true">
        <span className={s.auraAmber} />
        <span className={s.auraRed} />
        <span className={s.auraLive} />
      </div>

      <div
        className={s.stage}
        data-phase={frame.phase}
        data-lang={voiceLang ?? (live ? "en" : undefined)}
        data-detected={(live && frame.detected) || undefined}
        aria-hidden="true"
      >
        <span className={s.beam} />
        <div className={s.panel}>
          <div key={`${frame.cycle}-${frame.call}`} className={`${s.body} ${frame.outro ? s.out : ""}`}>
            <div className={s.head}>
              <div className={s.avatar} data-ringing={frame.phase === "ring" || undefined}>
                <span className={s.ring} />
                <span className={`${s.ring} ${s.ring2}`} />
                <span className={`${s.ring} ${s.ring3}`} />
                <svg viewBox="0 0 24 24" className={s.avatarIcon}>
                  <path
                    fill="currentColor"
                    d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z"
                  />
                </svg>
              </div>
              <div className="min-w-0 flex-1">
                <p className={s.kicker}>
                  {frame.phase === "ring" || frame.phase === "missed" ? "Incoming" : "On the line"} · {call.clock}
                </p>
                <p className={s.biz}>{call.business}</p>
                <p className={s.sub}>{call.place}</p>
              </div>
              <div className={s.pill} data-phase={frame.phase}>
                <span className={`${s.pillFace} ${s.pillRing}`}>
                  <i /> Ringing
                </span>
                <span className={`${s.pillFace} ${s.pillMissed}`}>
                  <i /> No answer
                </span>
                <span className={`${s.pillFace} ${s.pillLive}`}>
                  <i /> {frame.phase === "ended" ? "Done" : "Live"} <b>{mmss(frame.seconds)}</b>
                </span>
              </div>
            </div>

            <div className={s.lane}>
              <span className={s.laneLabel}>Owner’s phone</span>
              <span className={s.laneDots}>
                {[1, 2, 3].map((n) => (
                  <span key={n} className={s.dot} data-on={frame.rings >= n || undefined} />
                ))}
              </span>
              <span className={s.laneStatus}>
                {frame.phase === "ring" && "Ringing…"}
                {frame.phase === "missed" && <span className={s.statusMissed}>Nobody can pick up</span>}
                {live && <span className={s.statusLive}>BoloLine picked up</span>}
              </span>
            </div>

            <div className={s.wavebox}>
              <Waveform ref={wave} className={s.wave} />
              <span className={s.waveLabel}>
                {frame.speaking ? (frame.speaker === "agent" ? "BoloLine speaking" : "Caller speaking") : live ? "Listening" : "Waiting"}
              </span>
            </div>

            <div className={s.transcript}>
              {!live && (
                <div className={s.scene}>
                  <span className={s.sceneTime}>{call.clock}</span>
                  <span className={s.sceneLine}>{call.scene}</span>
                  <span className={s.sceneSub}>{frame.phase === "missed" ? "Nobody can pick up." : "The phone is ringing…"}</span>
                </div>
              )}
              <div className={s.transcriptInner}>
                {call.beats.map((b, i) => {
                  if (i > frame.beat || (i === frame.beat && frame.tokens === 0)) return null;
                  const done = i < frame.beat;
                  const toks = tokenize(b.text, b.lang);
                  const shown = done ? toks : toks.slice(0, frame.tokens);
                  const afterDetect = detectedBeat >= 0 && i > detectedBeat;
                  const label =
                    b.who === "agent" ? (
                      <>BoloLine{afterDetect && <> · in {call.langName}, shown in English</>}</>
                    ) : (
                      <>
                        Caller
                        {b.lang && <> · {call.nativeName}</>}
                        {afterDetect && <> · from {call.langName}</>}
                      </>
                    );
                  return (
                    <div key={i} className="contents">
                      <TranscriptBubble
                        who={b.who}
                        lang={b.lang}
                        voice={b.who === "agent" && afterDetect ? call.lang : undefined}
                        translation={b.translation && done ? b.translation : undefined}
                        label={label}
                        className={s.pop}
                      >
                        {shown.slice(0, -1).join("")}
                        <span key={shown.length} className={s.tok}>
                          {shown[shown.length - 1]}
                        </span>
                      </TranscriptBubble>
                      {i === detectedBeat && frame.detected && <LanguageChip code={call.lang} variant="detected" className={s.detect} />}
                    </div>
                  );
                })}
                {frame.phase === "ended" && <div className={s.ended}>Call ended {mmss(frame.seconds)} · summary texted to owner</div>}
              </div>
            </div>

            <Switchboard
              className={s.jacks}
              active={live ? (frame.detected ? call.lang : "en") : null}
              phase={frame.phase}
              label="Language lines"
            />
          </div>
        </div>
      </div>

      {notification && (
        <div className={s.noticeSlot} aria-hidden="true">
          <OwnerNotification
            show={frame.notify && !frame.outro}
            title={call.notice.title}
            detail={call.notice.detail}
            meta={
              <>
                {call.business} · caller spoke {call.langName}
              </>
            }
          />
        </div>
      )}
    </div>
  );
}
