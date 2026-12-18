"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type RefObject } from "react";

// Shared motion hooks. Every animated primitive uses these, so they all agree
// on reduced motion, off-screen pausing and hidden-tab pausing.

const RM = "(prefers-reduced-motion: reduce)";

function subscribeRM(cb: () => void) {
  const mq = window.matchMedia(RM);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

/**
 * True when the user asked for reduced motion. On the server, and during
 * hydration, it returns `serverValue` (default false), so render the moving
 * version first and let effects switch to the still.
 */
export function useReducedMotion(serverValue = false): boolean {
  return useSyncExternalStore(
    subscribeRM,
    () => window.matchMedia(RM).matches,
    () => serverValue,
  );
}

/** Non-hook check for effects and event handlers. */
export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia(RM).matches;
}

function subscribeVis(cb: () => void) {
  document.addEventListener("visibilitychange", cb);
  return () => document.removeEventListener("visibilitychange", cb);
}

/** False while the tab is hidden. Pause loops when it is. */
export function usePageVisible(): boolean {
  return useSyncExternalStore(
    subscribeVis,
    () => document.visibilityState !== "hidden",
    () => true,
  );
}

/**
 * Tracks whether `ref` is on screen. `once` keeps it true after the first
 * time it appears (for reveal-style effects).
 */
export function useInView<T extends Element>(
  ref: RefObject<T | null>,
  { rootMargin = "0px", threshold = 0, once = false }: { rootMargin?: string; threshold?: number; once?: boolean } = {},
): boolean {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        setInView(e.isIntersecting);
        if (e.isIntersecting && once) io.disconnect();
      },
      { rootMargin, threshold },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, rootMargin, threshold, once]);
  return inView;
}

/**
 * Runs `frame(now, dt)` every animation frame while `active` is true and the
 * tab is visible. `dt` is clamped to 80 ms so a resumed loop doesn't jump.
 */
export function useRafLoop(frame: (now: number, dt: number) => void, active: boolean) {
  const cb = useRef(frame);
  useEffect(() => {
    cb.current = frame;
  });
  const visible = usePageVisible();
  useEffect(() => {
    if (!active || !visible) return;
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(80, now - last);
      last = now;
      cb.current(now, dt);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [active, visible]);
}

/** Run `fn` once the browser is idle after first paint (or after `timeout`). */
export function whenIdle(fn: () => void, timeout = 800): () => void {
  if (typeof window === "undefined") return () => {};
  if ("requestIdleCallback" in window) {
    const id = window.requestIdleCallback(fn, { timeout });
    return () => window.cancelIdleCallback(id);
  }
  const id = globalThis.setTimeout(fn, 200);
  return () => globalThis.clearTimeout(id);
}
