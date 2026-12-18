// The language colour system. CSS uses the tokens (--color-lang-*, or
// data-lang="hi" → var(--lang)); canvas code uses LANG_HEX. Keep the two in
// step with src/app/globals.css.
import { LANGUAGES, type Language, type LanguageCode } from "@/lib/options";

export const LANG_HEX: Record<LanguageCode, string> = {
  en: "#9fb6ff",
  hi: "#ff9a3c",
  ur: "#3ee6a4",
  es: "#ff5ea8",
  vi: "#ffe066",
  zh: "#4fdcff",
};

export const LANG_CODES = LANGUAGES.map((l) => l.code);

export function langOf(code: LanguageCode): Language {
  const l = LANGUAGES.find((x) => x.code === code);
  if (!l) throw new Error(`Unknown language ${code}`);
  return l;
}

export function rgbOf(hex: string): [number, number, number] {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}
