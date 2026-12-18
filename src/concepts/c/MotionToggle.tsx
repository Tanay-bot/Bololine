"use client";

import { useState } from "react";

// Lets anyone stop the looping motion (WCAG 2.2.2). Scroll-linked effects
// still follow the scroll, which the reader controls.
export function MotionToggle() {
  const [paused, setPaused] = useState(false);
  return (
    <button
      type="button"
      className="kc-motion"
      aria-pressed={paused}
      onClick={(e) => {
        const next = !paused;
        setPaused(next);
        e.currentTarget.closest(".kc")?.toggleAttribute("data-kc-paused", next);
      }}
    >
      <span aria-hidden="true" className="kc-motion-icon">
        {paused ? "▶" : "❚❚"}
      </span>
      {paused ? "Play motion" : "Pause motion"}
    </button>
  );
}
