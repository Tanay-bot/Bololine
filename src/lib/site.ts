// Site-wide settings. Values that the team may need to change without a code
// edit (demo number, team email) come from environment variables; set them in
// Vercel → Project → Settings → Environment Variables and redeploy.

import { formatUsPhone } from "./options";

export { LANGUAGES, BUSINESS_TYPES, BEST_TIMES, formatUsPhone } from "./options";
export type { Language, LanguageCode } from "./options";

function demoNumber() {
  const raw = process.env.DEMO_PHONE_NUMBER?.trim();
  if (!raw) return null;
  const digits = raw.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
  if (digits.length !== 10) return null;
  return { tel: `+1${digits}`, display: formatUsPhone(digits) };
}

export const site = {
  name: "BoloLine",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  tagline: "Never miss a customer again, in any language",
  description:
    "BoloLine is a done-for-you AI phone receptionist for Fort Bend County businesses. It answers the calls you can’t pick up in English, Hindi, Urdu, Spanish, Vietnamese and Mandarin, takes orders and bookings, and texts you every message.",
  area: "Fort Bend County, Texas",
  cities: ["Sugar Land", "Stafford", "Missouri City", "Richmond"],
  /** null until the team sets DEMO_PHONE_NUMBER (Milestone 2). */
  demoNumber: demoNumber(),
  /** One shared team inbox. Never a student's personal address. */
  teamEmail: process.env.TEAM_EMAIL?.trim() || null,
  pricing: {
    setupDollars: 199,
    monthlyDollars: 99,
    foundingSpots: 5,
  },
  stats: [
    {
      value: "78%",
      text: "of consumers have stopped doing business with a company after an unanswered call.",
      source: "CallRail",
    },
    {
      value: "41.3%",
      text: "of Fort Bend County residents speak a language other than English at home.",
      source: "U.S. Census Bureau",
    },
  ],
} as const;

export const NAV = [
  { href: "/how-it-works", label: "How it works" },
  { href: "/pricing", label: "Pricing" },
  { href: "/restaurants", label: "Restaurants" },
  { href: "/salons", label: "Salons" },
  { href: "/auto-shops", label: "Auto shops" },
  { href: "/tutoring", label: "Tutoring" },
  { href: "/faq", label: "FAQ" },
  { href: "/about", label: "About" },
] as const;
