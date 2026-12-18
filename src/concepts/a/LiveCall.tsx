"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { DemoCall } from "./calls";
import { finalFrame, frameAt, frameKey, planAll, tokenize, type Frame } from "./timeline";
import { Waveform, type WaveHandle } from "./Waveform";

function mmss(s: number) {
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

// The hero: a phone call to a closing restaurant that plays itself, loops
// through four businesses and four languages, and pauses off screen.
export function LiveCall({
  calls,
  langs,
}: {
  calls: DemoCall[];
  langs: { code: string; nativeName: string; dir: "ltr" | "rtl" }[];
}) {
  const plan = useMemo(() => planAll(calls), [calls]);
  const [frame, setFrame] = useState<Frame>(() => frameAt(calls, plan, 0));
  const [still, setStill] = useState(false);
  const [inView, setInView] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const wave = useRef<WaveHandle>(null);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const pinned = /ca-t=(\d+)/.exec(window.location.hash);
    if (reduce || pinned) {
      const f = pinned ? frameAt(calls, plan, Number(pinned[1])) : finalFrame(calls, plan);
      const voice = { speaker: f.speaker, speaking: true, live: true, alarm: false };
      // Effects are the right place to pick the still frame: it depends on the
      // user's motion setting, which the server can't know.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFrame(f);
      setStill(true);
      setInView(true);
      requestAnimationFrame(() => wave.current?.draw(2400, voice, true));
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
      if (now > startAt && !document.hidden) virtual += dt;
      const f = frameAt(calls, plan, virtual);
      const k = frameKey(f);
      if (k !== key) {
        key = k;
        setFrame(f);
      }
      wave.current?.draw(now, {
        speaker: f.speaker,
        speaking: f.speaking,
        live: f.phase === "live" || f.phase === "ended",
        alarm: f.phase === "missed",
      });
      raf = requestAnimationFrame(loop);
    };

    const io = new IntersectionObserver(
      ([e]) => {
        setInView(e.intersectionRatio > 0.35);
        if (e.isIntersecting && !running) {
          running = true;
          last = performance.now();
          raf = requestAnimationFrame(loop);
        } else if (!e.isIntersecting && running) {
          running = false;
          cancelAnimationFrame(raf);
        }
      },
      { threshold: [0, 0.35, 0.6] },
    );
    io.observe(root.current!);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [calls, plan]);

  const call = calls[frame.call];
  const detectedBeat = call.beats.findIndex((b) => b.lang);
  const live = frame.phase === "live" || frame.phase === "ended";

  return (
    <div ref={root} className="ca-callwrap" data-phase={frame.phase} data-still={still || undefined}>
      <div className="ca-aura" aria-hidden="true">
        <span className="ca-aura-amber" />
        <span className="ca-aura-red" />
        <span className="ca-aura-cyan" />
      </div>

      <div
        className="ca-stage"
        data-phase={frame.phase}
        data-speaker={frame.speaking ? frame.speaker : undefined}
        data-notify={frame.notify || undefined}
        aria-hidden="true"
      >
        <span className="ca-beam" />
        <div className="ca-panel">
        <div key={frame.call} className={`ca-callbody ${frame.outro ? "is-out" : ""}`}>
          {/* who's calling */}
          <div className="ca-head">
            <div className="ca-avatar" data-ringing={frame.phase === "ring" || undefined}>
              <span className="ca-ring" />
              <span className="ca-ring ca-ring--2" />
              <span className="ca-ring ca-ring--3" />
              <svg viewBox="0 0 24 24" className="ca-avatar-icon">
                <path
                  fill="currentColor"
                  d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z"
                />
              </svg>
            </div>
            <div className="min-w-0 flex-1">
              <p className="ca-kicker">
                {frame.phase === "ring" || frame.phase === "missed" ? "Incoming" : "On the line"} · {call.clock}
              </p>
              <p className="ca-biz">{call.business}</p>
              <p className="ca-sub">{call.place}</p>
            </div>
            <div className="ca-pill" data-phase={frame.phase}>
              <span className="ca-pill-face ca-pill-face--ring">
                <i /> Ringing
              </span>
              <span className="ca-pill-face ca-pill-face--missed">
                <i /> No answer
              </span>
              <span className="ca-pill-face ca-pill-face--live">
                <i /> {frame.phase === "ended" ? "Done" : "Live"} <b className="ca-mono">{mmss(frame.seconds)}</b>
              </span>
            </div>
          </div>

          {/* owner's phone lane */}
          <div className="ca-lane">
            <span className="ca-lane-label">Owner’s phone</span>
            <span className="ca-lane-dots">
              {[1, 2, 3].map((n) => (
                <span key={n} className="ca-dot" data-on={frame.rings >= n || undefined} />
              ))}
            </span>
            <span className="ca-lane-status">
              {frame.phase === "ring" && "Ringing…"}
              {frame.phase === "missed" && <span className="text-[#ff7a8f]">Nobody can pick up</span>}
              {live && <span className="text-[#7ff3df]">BoloLine picked up</span>}
            </span>
          </div>

          {/* voice */}
          <div className="ca-wavebox">
            <Waveform ref={wave} className="ca-wave" />
            <span className="ca-wave-label ca-mono">
              {frame.speaking ? (frame.speaker === "agent" ? "BoloLine speaking" : "Caller speaking") : live ? "Listening" : "Waiting"}
            </span>
          </div>

          {/* transcript */}
          <div className="ca-transcript">
            {!live && (
              <div className="ca-scene">
                <span className="ca-scene-time ca-mono">{call.clock}</span>
                <span className="ca-scene-line">{call.scene}</span>
                <span className="ca-scene-sub">
                  {frame.phase === "missed" ? "Nobody can pick up." : "The phone is ringing…"}
                </span>
              </div>
            )}
            <div className="ca-transcript-inner">
              {call.beats.map((b, i) => {
                if (i > frame.beat || (i === frame.beat && frame.tokens === 0)) return null;
                const done = i < frame.beat;
                const toks = tokenize(b.text, b.lang);
                const shown = done ? toks : toks.slice(0, frame.tokens);
                const afterDetect = detectedBeat >= 0 && i > detectedBeat;
                return (
                  <div key={i} className="contents">
                    <div className={`ca-bubble ca-bubble--${b.who}`}>
                      <span className="ca-who">
                        {b.who === "agent" ? "BoloLine" : "Caller"}
                        {b.lang && <> · {call.nativeName}</>}
                        {afterDetect && b.who === "agent" && <> · speaking {call.langName}</>}
                        {afterDetect && b.who === "caller" && <> · from {call.langName}</>}
                      </span>
                      <p lang={b.lang} dir={b.lang === "ur" ? "rtl" : undefined} className={b.lang ? "ca-orig" : undefined}>
                        {shown.slice(0, -1).join("")}
                        <span key={shown.length} className="ca-tok">
                          {shown[shown.length - 1]}
                        </span>
                      </p>
                      {b.translation && done && <p className="ca-trans">“{b.translation}”</p>}
                    </div>
                    {i === detectedBeat && frame.detected && (
                      <div className="ca-detect">
                        <span className="ca-detect-dot" />
                        Language detected
                        <span lang={call.lang} className="ca-detect-lang">
                          {call.nativeName}
                        </span>
                        <span className="opacity-60">switching to {call.langName}</span>
                      </div>
                    )}
                  </div>
                );
              })}
              {frame.phase === "ended" && (
                <div className="ca-ended ca-mono">
                  Call ended {mmss(frame.seconds)} · summary texted to owner
                </div>
              )}
            </div>
          </div>

          {/* the switchboard: six language lines, the live one lit */}
          <div className="ca-jacks">
            {langs.map((l) => (
              <span
                key={l.code}
                className="ca-jack"
                data-on={(live && l.code === (frame.detected ? call.lang : "en")) || undefined}
              >
                <i />
                <span lang={l.code} dir={l.dir}>
                  {l.nativeName}
                </span>
              </span>
            ))}
          </div>
        </div>
        </div>
      </div>

      {/* The owner's lock-screen notification */}
      <div className="ca-notice" data-show={(frame.notify && !frame.outro && (inView || still)) || undefined} aria-hidden="true">
        <div className="ca-notice-icon">
          <svg viewBox="0 0 32 32" aria-hidden="true">
            <path d="M7 10a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v7a4 4 0 0 1-4 4h-6l-5 5v-5a4 4 0 0 1-3-4z" fill="#06070b" />
            <path d="M11 14c1.6-2.2 2.8-2.2 4 0s2.4 2.2 4 0 2.4-2.2 3-1.4" fill="none" stroke="#ffb547" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </div>
        <div className="min-w-0 flex-1">
          <p className="ca-notice-app">
            <span>BOLOLINE</span>
            <span>now</span>
          </p>
          <p className="ca-notice-title">{call.notice.title}</p>
          <p className="ca-notice-body">{call.notice.detail}</p>
          <p className="ca-notice-meta">
            {call.business} · caller spoke {call.langName}
          </p>
        </div>
      </div>
    </div>
  );
}
