"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { LanguageCode } from "@/lib/options";
import type { SampleLine } from "./samples";
import s from "./home.module.css";

// Only one clip plays at a time across the page.
const PLAY_EVENT = "bololine:sample-play";

function fmt(t: number) {
  if (!Number.isFinite(t)) return "0:00";
  const m = Math.floor(t / 60);
  const sec = Math.floor(t % 60);
  return `${m}:${String(sec).padStart(2, "0")}`;
}

/**
 * One "Hear it" track: play/pause, a progress line in the language colour,
 * and (when `lines` are given) the transcript, highlighting the line being
 * spoken. Rendered only for languages that have a file in SAMPLES.
 */
export function SamplePlayer({ code, name, src, lines }: { code: LanguageCode; name: string; src: string; lines?: SampleLine[] }) {
  const audio = useRef<HTMLAudioElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [dur, setDur] = useState(0);

  // The metadata may load before hydration, so read it once on mount too.
  useEffect(() => {
    const a = audio.current;
    if (a && a.readyState >= 1 && Number.isFinite(a.duration)) setDur(a.duration);
  }, []);

  useEffect(() => {
    const onOther = (e: Event) => {
      if ((e as CustomEvent<string>).detail !== src) audio.current?.pause();
    };
    window.addEventListener(PLAY_EVENT, onOther);
    return () => window.removeEventListener(PLAY_EVENT, onOther);
  }, [src]);

  // Smooth progress while playing (a CSS variable, no re-render per frame).
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    const loop = () => {
      const a = audio.current;
      if (a && bar.current && a.duration) bar.current.style.setProperty("--p", String(a.currentTime / a.duration));
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  const toggle = () => {
    const a = audio.current;
    if (!a) return;
    if (a.paused) {
      window.dispatchEvent(new CustomEvent(PLAY_EVENT, { detail: src }));
      void a.play();
    } else a.pause();
  };

  const current = lines ? lines.reduce((acc, l, i) => (time >= l.at ? i : acc), -1) : -1;
  const p = dur ? time / dur : 0;

  return (
    <div className={s.player} data-lang={code} data-playing={playing || undefined}>
      <button type="button" className={s.play} onClick={toggle} aria-label={`${playing ? "Pause" : "Play"} the ${name} sample`}>
        {playing ? (
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <rect x="6" y="5" width="4" height="14" rx="1.2" />
            <rect x="14" y="5" width="4" height="14" rx="1.2" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" />
          </svg>
        )}
      </button>
      <span className={s.playTrack}>
        <span ref={bar} className={s.playBar} style={{ "--p": p } as CSSProperties} />
      </span>
      <span className={s.playTime}>
        {fmt(time)}
        <span aria-hidden="true"> / </span>
        <span className="sr-only"> of </span>
        {fmt(dur)}
      </span>
      <audio
        ref={audio}
        src={src}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDur(e.currentTarget.duration)}
        onDurationChange={(e) => setDur(e.currentTarget.duration)}
      >
        <a href={src}>Download the {name} sample</a>
      </audio>
      {lines && lines.length > 0 && (
        <ol className={s.transcript} data-open={playing || time > 0 || undefined}>
          {lines.map((l, i) => (
            <li key={i} data-on={i === current || undefined} data-past={i < current || undefined} data-who={l.who}>
              <span className={s.lineWho}>{l.who === "agent" ? "BoloLine" : "Caller"}</span>
              <span lang={l.lang} dir={l.lang === "ur" ? "rtl" : undefined}>
                {l.text}
              </span>
              {l.translation && <span className={s.lineTrans}>“{l.translation}”</span>}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
