// The calls the CallCard plays, built from the sample calls in
// src/lib/industries.ts so the words stay the reviewed ones. Business names
// are the demo restaurant (Spice Garden) or clearly labelled examples.
import { INDUSTRIES, type Industry } from "@/lib/industries";
import type { LanguageCode } from "@/lib/options";
import type { ShopRef } from "@/components/motion/NightMap";
import { langOf } from "./languages";

export type Beat = {
  who: "agent" | "caller";
  /** Shown text. For the caller's first line this is the original script. */
  text: string;
  /** Language of `text` (only set when it isn't English). */
  lang?: LanguageCode;
  /** English translation, shown under an original-script line. */
  translation?: string;
};

export type DemoCall = {
  id: Industry["slug"];
  business: string;
  place: string;
  clock: string;
  /** What's happening at the business when the phone rings. */
  scene: string;
  lang: LanguageCode;
  langName: string;
  nativeName: string;
  dir: "ltr" | "rtl";
  beats: Beat[];
  notice: { title: string; detail: string };
  /** Which pin on the night map this call lands on. */
  shop: ShopRef;
};

function beatsFrom(industry: Industry): Beat[] {
  return industry.sample.lines.map((line) =>
    line.original
      ? { who: line.who, text: line.original.text, lang: line.original.lang, translation: line.text }
      : { who: line.who, text: line.text },
  );
}

function build(
  slug: Industry["slug"],
  meta: Omit<DemoCall, "id" | "lang" | "langName" | "nativeName" | "dir" | "beats">,
  extra: Beat[] = [],
): DemoCall {
  const industry = INDUSTRIES.find((i) => i.slug === slug)!;
  const lang = industry.sample.lines.find((l) => l.original)?.original?.lang ?? "en";
  const l = langOf(lang);
  return { id: slug, lang, langName: l.name, nativeName: l.nativeName, dir: l.dir, beats: [...beatsFrom(industry), ...extra], ...meta };
}

export const DEMO_CALLS: DemoCall[] = [
  build(
    "restaurants",
    {
      business: "Spice Garden",
      place: "Sugar Land, TX",
      clock: "6:47 PM",
      scene: "Dinner rush. Nobody can grab the phone.",
      notice: { title: "New pickup order request", detail: "Priya, 2 butter chicken, 4 garlic naan, 7:30 PM" },
      shop: "spice-garden",
    },
    [{ who: "caller", text: "Priya." }],
  ),
  build("salons", {
    business: "Example salon",
    place: "Fort Bend County, TX",
    clock: "6:12 PM",
    scene: "Mid-manicure. Hands full.",
    notice: { title: "New booking request", detail: "Gel manicure, Saturday morning" },
    shop: "salon",
  }),
  build("auto-shops", {
    business: "Example auto shop",
    place: "Fort Bend County, TX",
    clock: "11:20 AM",
    scene: "Everyone’s under a car.",
    notice: { title: "New appointment request", detail: "Oil change, Honda Civic, Saturday 9 AM" },
    shop: "auto-shop",
  }),
  build("tutoring", {
    business: "Example tutoring center",
    place: "Fort Bend County, TX",
    clock: "4:55 PM",
    scene: "Class is in session.",
    notice: { title: "New trial-class request", detail: "6th grade math, Thursday 5 PM" },
    shop: "tutoring",
  }),
];

/** The demo call for one industry page: `<CallCard calls={[callFor("salons")]} />`. */
export function callFor(slug: Industry["slug"]): DemoCall {
  return DEMO_CALLS.find((c) => c.id === slug)!;
}
