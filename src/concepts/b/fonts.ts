import { Bricolage_Grotesque, Yellowtail } from "next/font/google";

// Display face for the concept: Bricolage Grotesque, condensed and heavy for
// headlines. Yellowtail is only used for the neon "Spice Garden" sign.
export const display = Bricolage_Grotesque({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-cb-display",
  display: "swap",
});

export const neon = Yellowtail({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-cb-neon",
  display: "swap",
  preload: false,
});
