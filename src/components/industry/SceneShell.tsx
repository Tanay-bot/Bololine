"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { whenIdle } from "@/components/motion/hooks";
import s from "./scene.module.css";

/**
 * Frame for an industry illustration. Sets data-run only while the scene is
 * on screen and the tab is visible, which un-pauses its CSS loops. `phase`
 * drives the phone: "loop" in the hero, or the live call's phase.
 */
export function SceneShell({
  phase = "loop",
  className = "",
  children,
}: {
  phase?: "loop" | "ring" | "missed" | "live" | "ended";
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [run, setRun] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let onScreen = false;
    let ready = false;
    const update = () => setRun(ready && onScreen && !document.hidden);
    const io = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting;
      update();
    });
    io.observe(el);
    document.addEventListener("visibilitychange", update);
    // Loops wait until the page has settled, so they never compete with the first paint.
    let timer = 0;
    const cancelIdle = whenIdle(() => {
      timer = window.setTimeout(() => {
        ready = true;
        update();
      }, 1200);
    }, 2500);
    return () => {
      cancelIdle();
      window.clearTimeout(timer);
      io.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  return (
    <div ref={ref} className={`${s.shell} ${className}`} data-phase={phase} data-run={run || undefined} aria-hidden="true">
      {children}
    </div>
  );
}
