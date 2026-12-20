// Voice ids for the six supported languages.
//
// Every ElevenLabs account has the same 21 premade voices. Sarah is verified
// for English, Hindi, Spanish and Mandarin on eleven_multilingual_v2, so she
// is the safe default for every language until the M2.0 language spike picks
// better ones. Override per language with ELEVENLABS_VOICE_IDS:
//   ELEVENLABS_VOICE_IDS=hi:<voice_id>,ur:<voice_id>

import { LANGUAGES, type LanguageCode } from "../options";
import { cleanToken, type Logger } from "./keys";

/** Sarah (premade). Verified for en, hi, es and zh on eleven_multilingual_v2. */
export const DEFAULT_VOICE_ID = "EXAVITQu4vr4xnSDxMaL";

export const DEFAULT_VOICE_IDS: Record<LanguageCode, string> = {
  en: DEFAULT_VOICE_ID,
  hi: DEFAULT_VOICE_ID,
  ur: DEFAULT_VOICE_ID,
  es: DEFAULT_VOICE_ID,
  vi: DEFAULT_VOICE_ID,
  zh: DEFAULT_VOICE_ID,
};

const LANGUAGE_CODES = new Set<string>(LANGUAGES.map((l) => l.code));

export type VoiceOverrides = Partial<Record<LanguageCode, string>>;

/** Parse ELEVENLABS_VOICE_IDS ("hi:voiceId,ur:voiceId"); unknown codes are ignored with a warning. */
export function parseVoiceIdOverrides(
  raw: string | undefined,
  logger: Logger = console,
): VoiceOverrides {
  const out: VoiceOverrides = {};
  if (!raw || !raw.trim()) return out;
  for (const part of raw.split(",").map((p) => p.trim()).filter(Boolean)) {
    const colon = part.indexOf(":");
    if (colon <= 0) {
      logger.warn("[voice] ignoring an ELEVENLABS_VOICE_IDS entry without lang:voice_id form");
      continue;
    }
    const lang = cleanToken(part.slice(0, colon)).toLowerCase();
    const voiceId = cleanToken(part.slice(colon + 1));
    if (!LANGUAGE_CODES.has(lang)) {
      logger.warn(`[voice] ignoring unknown language "${lang}" in ELEVENLABS_VOICE_IDS`);
      continue;
    }
    if (!voiceId) continue;
    out[lang as LanguageCode] = voiceId;
  }
  return out;
}

export function voiceIdFor(language: LanguageCode, overrides: VoiceOverrides = {}): string {
  return overrides[language] ?? DEFAULT_VOICE_IDS[language] ?? DEFAULT_VOICE_ID;
}
