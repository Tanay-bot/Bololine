// The one font set for the whole site. Three Latin web fonts, nothing else:
//
//   Figtree          – everything (UI, body, display). Variable 300–900.
//   Instrument Serif – italic accent only ("in any language", <em> in headings).
//   Geist Mono       – kickers, timers, labels. Not preloaded (small text, swap is fine).
//
// Hindi, Urdu and Mandarin always use the phone's own fonts (see the :lang()
// rules in globals.css). Never add a web font for a non-Latin script.
//
// Figtree is declared with exactly the options src/app/layout.tsx uses, so the
// two declarations resolve to the same font files. The layout should switch to
// `fontVariables` from this file (see docs/DESIGN_SYSTEM.md).
import { Figtree, Geist_Mono, Instrument_Serif } from "next/font/google";

export const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

export const serif = Instrument_Serif({
  variable: "--font-instrument-serif",
  subsets: ["latin"],
  weight: "400",
  style: "italic",
  display: "swap",
});

export const mono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
  preload: false,
});

/** Put on <html> (or any wrapper) to expose all three font variables. */
export const fontVariables = `${figtree.variable} ${serif.variable} ${mono.variable}`;

/** The accent and mono variables only, for wrappers under a layout that already sets Figtree. */
export const accentFontVariables = `${serif.variable} ${mono.variable}`;
