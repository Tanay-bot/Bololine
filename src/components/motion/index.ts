// Motion primitives. Every one has a finished, still state for
// prefers-reduced-motion and pauses when off screen or in a hidden tab.
export { ScriptMorph, ANY_LANGUAGE, type MorphPhrase } from "./ScriptMorph";
export { Waveform, type Voice, type WaveHandle } from "./Waveform";
export { NightMap, type NightMapHandle, type FocusState, type ShopRef, type CallPhase } from "./NightMap";
export { CountUp } from "./CountUp";
export { StatFill, type StatFillProps } from "./StatFill";
export { Marquee, questionRows, type MarqueeRow, type MarqueeItem } from "./Marquee";
export { Reveal } from "./Reveal";
export { useReducedMotion, prefersReducedMotion, usePageVisible, useInView, useRafLoop, whenIdle } from "./hooks";
