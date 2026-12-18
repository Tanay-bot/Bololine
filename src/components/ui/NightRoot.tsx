import type { ReactNode } from "react";
import { accentFontVariables } from "@/lib/fonts";

/**
 * Turns everything inside into the night theme (dark background, moon text,
 * accent fonts) and paints the page background behind it. Wrap each new
 * page, or the (marketing) layout once Wave 3 is done:
 *   <NightRoot><SiteHeader /><main id="main">…</main><SiteFooter /></NightRoot>
 */
export function NightRoot({ children, grain = true, className = "" }: { children: ReactNode; grain?: boolean; className?: string }) {
  return (
    <div className={`night ${accentFontVariables} ${className}`}>
      <a
        href="#main"
        className="absolute -left-[9999px] top-3 z-[90] rounded-xl bg-moon px-3 py-2 font-bold text-night-950 focus:left-3"
      >
        Skip to content
      </a>
      {children}
      {grain && <div aria-hidden="true" className="grain pointer-events-none fixed inset-0 z-[80]" />}
    </div>
  );
}
