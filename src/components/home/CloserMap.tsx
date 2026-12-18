"use client";

import dynamic from "next/dynamic";

// The closer's dimmed night map. Same chunk as the hero's map, loaded only
// after hydration; NightMap itself waits until it is near the screen.
const NightMap = dynamic(() => import("@/components/motion/NightMap").then((m) => m.NightMap), { ssr: false });

export function CloserMap() {
  return <NightMap focus={{ x: 0.5, y: 0.62 }} focusMobile={{ x: 0.5, y: 0.7 }} zoom={0.85} label={false} stillLang="es" />;
}
