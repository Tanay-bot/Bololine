// The voice platform the app uses. VOICE_PLATFORM picks the provider
// (default "elevenlabs"); the adapter exists so a future Retell/Vapi swap
// touches only this folder. Unknown platforms fail when called, not at import,
// so a build never needs environment variables.

import { createElevenLabsVoice } from "./elevenlabs";
import { VoiceConfigError, type VoicePlatform } from "./types";

export * from "./types";
export { DEFAULT_VOICE_ID, DEFAULT_VOICE_IDS } from "./voices";

function normalizePlatform(raw: string | undefined): string {
  const value = (raw ?? "").trim().toLowerCase();
  return value || "elevenlabs";
}

function unsupportedPlatform(platform: string): VoicePlatform {
  const fail = (): never => {
    throw new VoiceConfigError(
      `VOICE_PLATFORM="${platform}" is not supported yet. Use "elevenlabs".`,
    );
  };
  return {
    syncAgent: async () => fail(),
    verifyWebhook: async () => fail(),
    parsePostCall: () => fail(),
  };
}

export function createVoice(
  platform: string,
  env: Record<string, string | undefined> = process.env,
): VoicePlatform {
  if (platform === "elevenlabs") return createElevenLabsVoice({ env });
  return unsupportedPlatform(platform);
}

let cached: { platform: string; voice: VoicePlatform } | null = null;

/** The configured voice platform, created on first use. */
export function getVoice(env: Record<string, string | undefined> = process.env): VoicePlatform {
  const platform = normalizePlatform(env.VOICE_PLATFORM);
  if (!cached || cached.platform !== platform) {
    cached = { platform, voice: createVoice(platform, env) };
  }
  return cached.voice;
}

/** Lazy proxy over getVoice(), so importing this module has no side effects. */
export const voice: VoicePlatform = {
  syncAgent: (input) => getVoice().syncAgent(input),
  verifyWebhook: (rawBody, headers) => getVoice().verifyWebhook(rawBody, headers),
  parsePostCall: (body) => getVoice().parsePostCall(body),
};
