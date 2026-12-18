"use client";

import dynamic from "next/dynamic";
import { createContext, useContext, useRef, type ReactNode } from "react";
import type { NightMapHandle } from "@/components/motion/NightMap";
import { CallCard, type CallFrameEvent } from "./CallCard";
import type { DemoCall } from "./call-script";

// Wires the hero's two halves together: the CallCard reports every frame,
// and the NightMap behind it plays the same call on the same pin.
// The map is pure decoration and draws only on canvas, so its code loads in
// its own chunk after hydration (keeps the first long task short).
const NightMap = dynamic(() => import("@/components/motion/NightMap").then((m) => m.NightMap), { ssr: false });

const Ctx = createContext<{ map: React.RefObject<NightMapHandle | null> } | null>(null);

export function HeroSync({ children }: { children: ReactNode }) {
  const map = useRef<NightMapHandle | null>(null);
  return <Ctx.Provider value={{ map }}>{children}</Ctx.Provider>;
}

export function HeroMap({ className }: { className?: string }) {
  const ctx = useContext(Ctx);
  return (
    <NightMap
      ref={ctx?.map}
      className={className}
      focus={{ x: 0.513, y: 0.56 }}
      zoom={0.66}
      focusMobile={{ x: 0.7, y: 0.085 }}
      from={[95, 200]}
      fromMobile={[150, 215]}
      labelSide="below"
      labelBounds={[0.455, 0.575]}
    />
  );
}

export function HeroCall({ calls, className }: { calls?: DemoCall[]; className?: string }) {
  const ctx = useContext(Ctx);
  // CallCard reads onFrame through a ref, so a fresh function each render is fine.
  const onFrame = ({ frame, call, lang, key }: CallFrameEvent) => {
    ctx?.map.current?.setFocus({ key, shop: call.shop, phase: frame.phase, lang, label: call.business });
  };
  return <CallCard calls={calls} onFrame={onFrame} className={className} />;
}
