import type { LanguageCode } from "@/lib/options";

// "Speak" in the six languages BoloLine answers in. Each one gets its own
// poster colour. The non-English words need a native-speaker check.
export type SpeakWord = {
  lang: LanguageCode;
  word: string;
  language: string;
  native: string;
  dir: "ltr" | "rtl";
  bg: string;
  fg: string;
  accent: string;
  /** Which font stack the giant word uses. */
  script: "latin" | "deva" | "arab" | "han";
};

export const SPEAK: SpeakWord[] = [
  { lang: "hi", word: "बोलो", language: "Hindi", native: "हिन्दी", dir: "ltr", bg: "var(--mari)", fg: "var(--ink)", accent: "var(--chili)", script: "deva" },
  { lang: "ur", word: "بولو", language: "Urdu", native: "اردو", dir: "rtl", bg: "var(--rani)", fg: "var(--paper)", accent: "var(--mari)", script: "arab" },
  { lang: "es", word: "Habla", language: "Spanish", native: "Español", dir: "ltr", bg: "var(--chili)", fg: "var(--paper)", accent: "var(--ink)", script: "latin" },
  { lang: "vi", word: "Nói", language: "Vietnamese", native: "Tiếng Việt", dir: "ltr", bg: "var(--cobalt)", fg: "var(--paper)", accent: "var(--chili)", script: "latin" },
  { lang: "zh", word: "说", language: "Mandarin", native: "中文", dir: "ltr", bg: "var(--ink)", fg: "var(--chili)", accent: "var(--mari)", script: "han" },
  { lang: "en", word: "Speak", language: "English", native: "English", dir: "ltr", bg: "var(--paper)", fg: "var(--ink)", accent: "var(--rani)", script: "latin" },
];
