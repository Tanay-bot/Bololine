// Turns a saved call transcript (ElevenLabs JSON from calls.transcript) into
// simple lines for TranscriptBubble. Handles the real shape saved by the
// post-call webhook: an array of { role: "agent" | "user", message, ...,
// time_in_call_secs, conversation_turn_metrics: { language } }. Tool-call
// turns have message "null" and are skipped.

import type { LanguageCode } from "../options";

export type TranscriptLine = {
  who: "agent" | "caller";
  text: string;
  language: LanguageCode | null;
  timeSeconds: number | null;
};

const CODES = new Set(["en", "hi", "ur", "es", "vi", "zh"]);

function asLanguage(value: unknown): LanguageCode | null {
  if (typeof value !== "string") return null;
  const base = value.trim().toLowerCase().split(/[-_]/)[0];
  return CODES.has(base) ? (base as LanguageCode) : null;
}

export function normalizeTranscript(transcript: unknown, callLanguage?: string | null): TranscriptLine[] {
  if (!Array.isArray(transcript)) return [];
  const fallback = asLanguage(callLanguage);
  const lines: TranscriptLine[] = [];

  for (const entry of transcript) {
    if (!entry || typeof entry !== "object") continue;
    const row = entry as Record<string, unknown>;
    const raw = typeof row.message === "string" ? row.message.trim() : "";
    if (!raw || raw.toLowerCase() === "null") continue;

    const role = typeof row.role === "string" ? row.role.toLowerCase() : "";
    const who: "agent" | "caller" = role === "agent" || role === "assistant" ? "agent" : "caller";

    const metrics = row.conversation_turn_metrics;
    const turnLanguage =
      metrics && typeof metrics === "object"
        ? asLanguage((metrics as Record<string, unknown>).language)
        : null;
    const language = (who === "agent" ? turnLanguage : null) ?? fallback;

    const time = typeof row.time_in_call_secs === "number" && Number.isFinite(row.time_in_call_secs)
      ? row.time_in_call_secs
      : null;

    lines.push({ who, text: raw, language, timeSeconds: time });
  }
  return lines;
}
