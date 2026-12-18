// Concept A: the calls that play in the hero, built from the sample calls in
// src/lib/industries.ts so the words stay the reviewed ones.
import { INDUSTRIES, type Industry } from "@/lib/industries";
import { LANGUAGES, type LanguageCode } from "@/lib/options";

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
  id: string;
  business: string;
  place: string;
  clock: string;
  from: string;
  /** What's happening at the business when the phone rings. */
  scene: string;
  lang: LanguageCode;
  langName: string;
  nativeName: string;
  dir: "ltr" | "rtl";
  beats: Beat[];
  notice: { title: string; detail: string };
};

function langOf(code: LanguageCode) {
  const l = LANGUAGES.find((x) => x.code === code);
  if (!l) throw new Error(code);
  return l;
}

function beatsFrom(industry: Industry): Beat[] {
  return industry.sample.lines.map((line) =>
    line.original
      ? { who: line.who, text: line.original.text, lang: line.original.lang, translation: line.text }
      : { who: line.who, text: line.text },
  );
}

function build(
  slug: Industry["slug"],
  lang: LanguageCode,
  meta: Omit<DemoCall, "id" | "lang" | "langName" | "nativeName" | "dir" | "beats">,
  extra: Beat[] = [],
): DemoCall {
  const industry = INDUSTRIES.find((i) => i.slug === slug)!;
  const l = langOf(lang);
  return {
    id: slug,
    lang,
    langName: l.name,
    nativeName: l.nativeName,
    dir: l.dir,
    beats: [...beatsFrom(industry), ...extra],
    ...meta,
  };
}

export const CALLS: DemoCall[] = [
  build(
    "restaurants",
    "hi",
    {
      business: "Spice Garden",
      place: "Sugar Land, TX",
      clock: "9:47 PM",
      from: "(281) 555-0142",
      scene: "The kitchen is closing up.",
      notice: {
        title: "New pickup order request",
        detail: "Priya, 2 butter chicken, 4 garlic naan, 7:30 PM",
      },
    },
    [{ who: "caller", text: "Priya." }],
  ),
  build("salons", "es", {
    business: "Example salon",
    place: "Fort Bend County, TX",
    clock: "6:12 PM",
    from: "Mobile caller",
    scene: "Mid-manicure. Hands full.",
    notice: { title: "New booking request", detail: "Gel manicure, Saturday morning" },
  }),
  build("auto-shops", "vi", {
    business: "Example auto shop",
    place: "Fort Bend County, TX",
    clock: "11:20 AM",
    from: "Mobile caller",
    scene: "Everyone’s under a car.",
    notice: { title: "New appointment request", detail: "Oil change, Honda Civic, Saturday 9 AM" },
  }),
  build("tutoring", "zh", {
    business: "Example tutoring center",
    place: "Fort Bend County, TX",
    clock: "4:55 PM",
    from: "Mobile caller",
    scene: "Class is in session.",
    notice: { title: "New trial-class request", detail: "6th grade math, Thursday 5 PM" },
  }),
];

/** "in any language", in each of the six languages. Needs a native-speaker check. */
export const ANY_LANGUAGE: { lang: LanguageCode; text: string; dir: "ltr" | "rtl" }[] = [
  { lang: "en", text: "in any language", dir: "ltr" },
  { lang: "hi", text: "किसी भी भाषा में", dir: "ltr" },
  { lang: "ur", text: "کسی بھی زبان میں", dir: "rtl" },
  { lang: "es", text: "en cualquier idioma", dir: "ltr" },
  { lang: "vi", text: "bằng bất kỳ ngôn ngữ nào", dir: "ltr" },
  { lang: "zh", text: "用任何语言", dir: "ltr" },
];
