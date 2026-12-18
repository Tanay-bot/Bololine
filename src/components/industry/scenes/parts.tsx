import type { CSSProperties, ReactNode } from "react";
import s from "../scene.module.css";

// Shared bits of the four industry illustrations. The scenes are pure SVG,
// server-rendered and decorative (aria-hidden). Their motion is CSS only and
// reacts to data-phase on an ancestor (see SceneShell / CallStage):
//   loop  → the hero: the phone rings every few seconds and nobody answers
//   ring / missed / live / ended → follows the sample call frame by frame

/** Delay helper for staggered CSS loops. */
export const d = (sec: number, extra?: CSSProperties): CSSProperties => ({ animationDelay: `${sec}s`, ...extra });

/**
 * The business's phone, somewhere in the scene, with its ripples, the halo
 * that changes colour with the call, and the line BoloLine picks it up on.
 */
export function Ringer({ id, x, y, children, scale = 1 }: { id: string; x: number; y: number; children: ReactNode; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <circle r="40" className={s.halo} fill={`url(#${id}-ph)`} />
      <g className={s.ripples}>
        <circle r="13" className={s.ripple} />
        <circle r="13" className={s.ripple} style={d(0.45)} />
        <circle r="13" className={s.ripple} style={d(0.9)} />
      </g>
      {/* BoloLine's line out of the scene, drawn when it picks up */}
      <path d="M0 -14 C 0 -60, 30 -90, 70 -150" className={s.uplink} pathLength={100} />
      <g className={s.device}>{children}</g>
      <g className={s.badge}>
        <circle cx="13" cy="-13" r="7" />
        <path d="M9.6 -13.2l2.4 2.4 4.4-4.6" />
      </g>
    </g>
  );
}

/** Soft radial vignette + lang-coloured floor glow, shared by all scenes. */
export function SceneDefs({ id }: { id: string }) {
  return (
    <>
      <radialGradient id={`${id}-vig`} cx="0.5" cy="0.45" r="0.75">
        <stop offset="0.55" stopColor="#05060a" stopOpacity="0" />
        <stop offset="1" stopColor="#05060a" stopOpacity="0.9" />
      </radialGradient>
      <radialGradient id={`${id}-lang`} cx="0.5" cy="1" r="0.7">
        <stop offset="0" style={{ stopColor: "var(--lang)" }} stopOpacity="0.32" />
        <stop offset="1" style={{ stopColor: "var(--lang)" }} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-ph`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" style={{ stopColor: "var(--ph)" }} stopOpacity="0.55" />
        <stop offset="0.45" style={{ stopColor: "var(--ph)" }} stopOpacity="0.18" />
        <stop offset="1" style={{ stopColor: "var(--ph)" }} stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${id}-cone`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffd9a0" stopOpacity="0.42" />
        <stop offset="1" stopColor="#ffd9a0" stopOpacity="0" />
      </linearGradient>
      <linearGradient id={`${id}-steel`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#4a4553" />
        <stop offset="0.15" stopColor="#2a2631" />
        <stop offset="1" stopColor="#141118" />
      </linearGradient>
    </>
  );
}

export function SceneTop({ id }: { id: string }) {
  return (
    <>
      <rect width="480" height="360" fill={`url(#${id}-lang)`} className={s.langWash} />
      <rect width="480" height="360" fill={`url(#${id}-vig)`} />
    </>
  );
}

/** A small smartphone lying on a surface (salon, garage, classroom). */
export function FlatPhone() {
  return (
    <>
      <rect x="-11" y="-6" width="22" height="12" rx="3" fill="#0d0f15" stroke="#4a5063" strokeWidth="1" />
      <rect x="-9" y="-4.4" width="18" height="8.8" rx="2" className={s.screen} />
    </>
  );
}
