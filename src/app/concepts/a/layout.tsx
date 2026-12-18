import type { Metadata, Viewport } from "next";
import { Geist_Mono, Instrument_Serif } from "next/font/google";
import "@/concepts/a/concept-a.css";

const serif = Instrument_Serif({
  variable: "--ca-serif",
  subsets: ["latin"],
  weight: "400",
  style: "italic",
  display: "swap",
});
const mono = Geist_Mono({ variable: "--ca-mono", subsets: ["latin"], display: "swap", preload: false });

export const metadata: Metadata = {
  title: "Concept A: Live Switchboard",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#06070b",
  colorScheme: "dark",
};

export default function ConceptALayout({ children }: LayoutProps<"/concepts/a">) {
  return <div className={`ca-root ${serif.variable} ${mono.variable}`}>{children}</div>;
}
