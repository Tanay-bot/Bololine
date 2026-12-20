// Small shared text helpers with one owner each: pasted-token cleanup and
// language-code normalization. The six language codes must match the database
// enum (businesses.primary_language, calls.language, requests.language).

import { LANGUAGES, type LanguageCode } from "./options";

const LANGUAGE_CODES: readonly string[] = LANGUAGES.map((l) => l.code);

/**
 * Remove surrounding whitespace, angle brackets and quotes that people often
 * paste along with a key or secret (for example `<sk_...>` or `"key1:sk_..."`).
 */
export function cleanToken(raw: string | undefined): string {
  let s = (raw ?? "").trim();
  while (s.length >= 2 && /^[<"']/.test(s) && /[>"']$/.test(s[s.length - 1])) {
    s = s.slice(1, -1).trim();
  }
  return s.replace(/^[<"']+/, "").replace(/[>"']+$/, "").trim();
}

/** "es-MX" / "zh_CN" / "ES" -> our language code, else null. */
export function normalizeLanguageCode(value: unknown): LanguageCode | null {
  if (typeof value !== "string") return null;
  const base = value.trim().toLowerCase().replace("_", "-").split("-")[0];
  return LANGUAGE_CODES.includes(base) ? (base as LanguageCode) : null;
}
