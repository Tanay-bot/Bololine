import type { Metadata, Viewport } from "next";
import { Anybody, Instrument_Serif } from "next/font/google";
import "@/concepts/c/kinetic.css";

// Concept C, "Kinetic Type". A throwaway design prototype: not indexed.

// Anybody is a variable font with a huge width axis (50–150) and weight axis
// (100–900). The width axis is what makes the type "move".
const anybody = Anybody({
  variable: "--kc-anybody",
  subsets: ["latin"],
  axes: ["wdth"],
  display: "swap",
});

// Vietnamese and extended-Latin glyphs (ữ, ạ, ế…) come from a second,
// non-preloaded copy so they don't delay first paint. The browser falls
// through to it per glyph.
const anybodyExt = Anybody({
  variable: "--kc-anybody-ext",
  subsets: ["latin-ext", "vietnamese"],
  axes: ["wdth"],
  display: "swap",
  preload: false,
});

const serif = Instrument_Serif({
  variable: "--kc-serif",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Concept C · Kinetic Type",
  description: "BoloLine design prototype, concept C.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#fff1de",
};

export default function ConceptCLayout({ children }: LayoutProps<"/concepts/c">) {
  return <div className={`kc ${anybody.variable} ${anybodyExt.variable} ${serif.variable}`}>{children}</div>;
}
