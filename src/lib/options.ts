// Shared constants that are safe to use in client components (no env vars).

export type LanguageCode = "en" | "hi" | "ur" | "es" | "vi" | "zh";

export type Language = {
  code: LanguageCode;
  name: string; // English name
  nativeName: string;
  dir: "ltr" | "rtl";
  // A line in this language for the home page. Every non-English line must be
  // checked by a native speaker on the team before launch; flip `reviewed`
  // to true once it has been.
  tagline: string;
  reviewed: boolean;
};

export const LANGUAGES: Language[] = [
  {
    code: "en",
    name: "English",
    nativeName: "English",
    dir: "ltr",
    tagline: "We speak your customers’ language.",
    reviewed: true,
  },
  {
    code: "hi",
    name: "Hindi",
    nativeName: "हिन्दी",
    dir: "ltr",
    tagline: "हम आपके ग्राहकों की भाषा बोलते हैं।",
    reviewed: false,
  },
  {
    code: "ur",
    name: "Urdu",
    nativeName: "اردو",
    dir: "rtl",
    tagline: "ہم آپ کے گاہکوں کی زبان بولتے ہیں۔",
    reviewed: false,
  },
  {
    code: "es",
    name: "Spanish",
    nativeName: "Español",
    dir: "ltr",
    tagline: "Hablamos el idioma de sus clientes.",
    reviewed: false,
  },
  {
    code: "vi",
    name: "Vietnamese",
    nativeName: "Tiếng Việt",
    dir: "ltr",
    tagline: "Chúng tôi nói ngôn ngữ của khách hàng bạn.",
    reviewed: false,
  },
  {
    code: "zh",
    name: "Mandarin",
    nativeName: "中文",
    dir: "ltr",
    tagline: "我们说您顾客的语言。",
    reviewed: false,
  },
];

export const BUSINESS_TYPES = [
  { value: "restaurant", label: "Restaurant" },
  { value: "salon", label: "Salon" },
  { value: "auto_shop", label: "Auto shop" },
  { value: "tutoring", label: "Tutoring center" },
  { value: "other", label: "Other local service" },
] as const;

export const BEST_TIMES = [
  { value: "weekday_morning", label: "Weekday morning" },
  { value: "weekday_afternoon", label: "Weekday afternoon" },
  { value: "weekday_evening", label: "Weekday evening" },
  { value: "weekend", label: "Weekend" },
  { value: "anytime", label: "Any time, call me first" },
] as const;

/** Digits-only US number → "(281) 555-0100". Returns the input if it isn't 10/11 digits. */
export function formatUsPhone(e164OrDigits: string): string {
  const digits = e164OrDigits.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
  if (digits.length !== 10) return e164OrDigits;
  return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
}
