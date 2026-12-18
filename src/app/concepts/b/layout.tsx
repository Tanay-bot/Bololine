import type { Metadata, Viewport } from "next";
import { display, neon } from "@/concepts/b/fonts";
import "@/concepts/b/concept-b.css";

export const metadata: Metadata = {
  title: "Concept B: Fort Bend at Night",
  description: "Design prototype: BoloLine as a living night map of Fort Bend County's phone lines.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#05070f",
  colorScheme: "dark",
};

export default function ConceptBLayout({ children }: { children: React.ReactNode }) {
  return <div className={`cb-root ${display.variable} ${neon.variable}`}>{children}</div>;
}
