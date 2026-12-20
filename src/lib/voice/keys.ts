// ElevenLabs API key ring.
//
// ELEVENLABS_API_KEYS holds one or more keys, comma-separated:
//   ELEVENLABS_API_KEYS=key1:sk_...,key2:sk_...,key3:sk_...
// Each entry is "label:key"; the label is only for logs and for pinning an
// agent to the key that owns it. A bare key gets the label key1, key2, ... by
// position. A single ELEVENLABS_API_KEY still works instead.
//
// Keys are used in turn. On 401/402/403/429 a key rests for a minute and the
// next key takes over (each key may be a separate account with its own
// credits). Other errors are not retried. Key material is never logged,
// returned or put in an error message.

import { cleanToken } from "../text";
import { VoiceApiError, VoiceConfigError } from "./types";

export { cleanToken };

export const KEY_COOLDOWN_MS = 60_000;
export const DEFAULT_API_BASE_URL = "https://api.elevenlabs.io";

export type ApiKeyEntry = { label: string; key: string };

export type Logger = { warn: (...args: unknown[]) => void };

/** Replace any configured key value that appears in a string with [redacted]. */
export function redactKeyMaterial(text: string, keys: readonly ApiKeyEntry[]): string {
  let out = text;
  for (const entry of keys) {
    if (entry.key) out = out.split(entry.key).join("[redacted]");
  }
  return out;
}

/** A short, safe one-line detail from an API error body for error messages. */
export function sanitizeApiDetail(raw: string, keys: readonly ApiKeyEntry[], maxLength = 240): string {
  const redacted = redactKeyMaterial(raw, keys).replace(/\s+/g, " ").trim();
  if (!redacted) return "";
  try {
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === "object") {
      const record = parsed as Record<string, unknown>;
      const detail = record.detail ?? record.error ?? parsed;
      if (typeof detail === "string") return redactKeyMaterial(detail, keys).slice(0, maxLength);
      if (detail && typeof detail === "object") {
        const inner = detail as Record<string, unknown>;
        const message = inner.message ?? inner.msg ?? inner.status ?? inner.code;
        if (typeof message === "string") {
          return redactKeyMaterial(message, keys).replace(/\s+/g, " ").trim().slice(0, maxLength);
        }
      }
    }
  } catch {
    // Not JSON: fall back to the redacted text.
  }
  return redacted.slice(0, maxLength);
}

/**
 * Read the configured keys. Throws VoiceConfigError with a message that names
 * labels only, never key material. Call this when a request is made, not at
 * module import time, so builds and tests work without keys.
 */
export function parseApiKeys(env: Record<string, string | undefined>): ApiKeyEntry[] {
  const multiRaw = env.ELEVENLABS_API_KEYS?.trim();
  const singleRaw = env.ELEVENLABS_API_KEY?.trim();
  const entries: ApiKeyEntry[] = [];

  if (multiRaw) {
    let list = multiRaw;
    if (list.length >= 2 && /^["']/.test(list) && list[list.length - 1] === list[0]) {
      list = list.slice(1, -1).trim();
    }
    const parts = list.split(",").map((p) => p.trim()).filter(Boolean);
    parts.forEach((part, index) => {
      const colon = part.indexOf(":");
      const rawLabel = colon > 0 ? cleanToken(part.slice(0, colon)) : "";
      const label = rawLabel || `key${index + 1}`;
      const key = cleanToken(colon >= 0 ? part.slice(colon + 1) : part);
      if (!key) {
        throw new VoiceConfigError(
          `ElevenLabs key "${label}" has no key value. Check ELEVENLABS_API_KEYS (format: key1:sk_...,key2:sk_...).`,
        );
      }
      entries.push({ label, key });
    });
    if (entries.length === 0) {
      throw new VoiceConfigError(
        "ELEVENLABS_API_KEYS is set but has no usable keys. Format: key1:sk_...,key2:sk_...",
      );
    }
  } else if (singleRaw) {
    const key = cleanToken(singleRaw);
    if (!key) throw new VoiceConfigError("ELEVENLABS_API_KEY is empty.");
    entries.push({ label: "key1", key });
  }

  if (entries.length === 0) {
    throw new VoiceConfigError(
      "No ElevenLabs API keys are configured. Set ELEVENLABS_API_KEYS (for example key1:sk_...) or ELEVENLABS_API_KEY.",
    );
  }

  const seen = new Set<string>();
  for (const entry of entries) {
    if (seen.has(entry.label)) {
      throw new VoiceConfigError(
        `Duplicate ElevenLabs key label "${entry.label}" in ELEVENLABS_API_KEYS. Give each key its own label.`,
      );
    }
    seen.add(entry.label);
  }
  return entries;
}

export type KeyRingOptions = {
  keys: ApiKeyEntry[];
  fetchImpl?: typeof fetch;
  now?: () => number;
  cooldownMs?: number;
  baseUrl?: string;
  logger?: Logger;
};

export type KeyRequestOptions = {
  method?: string;
  body?: unknown;
  /** Use only this key label (no rotation, no failover). For the agent's owning key. */
  pinnedLabel?: string;
};

export type KeyRequestResult<T> = {
  data: T;
  keyLabel: string;
  status: number;
};

export class ElevenLabsKeyRing {
  private readonly keys: ApiKeyEntry[];
  private readonly fetchImpl: typeof fetch;
  private readonly now: () => number;
  private readonly cooldownMs: number;
  private readonly baseUrl: string;
  private readonly logger: Logger;
  private nextIndex = 0;
  private readonly restingUntil = new Map<string, number>();

  constructor(options: KeyRingOptions) {
    if (options.keys.length === 0) {
      throw new VoiceConfigError("No ElevenLabs API keys are configured.");
    }
    const fetchImpl = options.fetchImpl ?? (globalThis.fetch as typeof fetch | undefined);
    if (!fetchImpl) {
      throw new VoiceConfigError("No fetch implementation is available for ElevenLabs requests.");
    }
    this.keys = options.keys;
    this.fetchImpl = fetchImpl;
    this.now = options.now ?? (() => Date.now());
    this.cooldownMs = options.cooldownMs ?? KEY_COOLDOWN_MS;
    this.baseUrl = (options.baseUrl ?? DEFAULT_API_BASE_URL).replace(/\/+$/, "");
    this.logger = options.logger ?? console;
  }

  /** Labels of all configured keys, in order. For logs and error messages only. */
  labels(): string[] {
    return this.keys.map((k) => k.label);
  }

  private order(pinnedLabel?: string): { entries: ApiKeyEntry[]; pinned: boolean } {
    if (pinnedLabel) {
      const found = this.keys.find((k) => k.label === pinnedLabel);
      if (!found) {
        throw new VoiceConfigError(
          `ElevenLabs key label "${pinnedLabel}" is not in ELEVENLABS_API_KEYS.`,
        );
      }
      return { entries: [found], pinned: true };
    }
    const now = this.now();
    const rotated = [...this.keys.slice(this.nextIndex), ...this.keys.slice(0, this.nextIndex)];
    const healthy = rotated.filter((k) => (this.restingUntil.get(k.label) ?? 0) <= now);
    // If every key is resting, try them all in order anyway: a stretch of
    // failures should not stop the next request from trying again.
    return { entries: healthy.length > 0 ? healthy : rotated, pinned: false };
  }

  private indexOf(label: string): number {
    return this.keys.findIndex((k) => k.label === label);
  }

  async requestJson<T = unknown>(
    path: string,
    options: KeyRequestOptions = {},
  ): Promise<KeyRequestResult<T>> {
    const method = (options.method ?? "GET").toUpperCase();
    const { entries, pinned } = this.order(options.pinnedLabel);
    const url = path.startsWith("http")
      ? path
      : `${this.baseUrl}${path.startsWith("/") ? path : `/${path}`}`;
    const bodyText = options.body === undefined ? undefined : JSON.stringify(options.body);

    for (let i = 0; i < entries.length; i++) {
      const entry = entries[i];
      const headers: Record<string, string> = {
        "xi-api-key": entry.key,
        accept: "application/json",
      };
      if (bodyText !== undefined) headers["content-type"] = "application/json";

      let response: Response;
      try {
        response = await this.fetchImpl(url, { method, headers, body: bodyText });
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        throw new VoiceApiError(
          `Could not reach ElevenLabs: ${sanitizeApiDetail(message, this.keys)}`,
          { status: null, keyLabel: entry.label },
        );
      }

      if (response.ok) {
        let data: unknown = null;
        const text = await response.text();
        if (text.trim()) {
          try {
            data = JSON.parse(text);
          } catch {
            data = text;
          }
        }
        if (!pinned) this.nextIndex = (this.indexOf(entry.label) + 1) % this.keys.length;
        return { data: data as T, keyLabel: entry.label, status: response.status };
      }

      let rawDetail = "";
      try {
        rawDetail = await response.text();
      } catch {
        // Keep the status code error even if the body cannot be read.
      }
      const detail = sanitizeApiDetail(rawDetail, this.keys);
      const apiError = new VoiceApiError(
        response.status === 402
          ? `ElevenLabs reports insufficient credits (HTTP 402) with key "${entry.label}". Add credits or upgrade that account's plan before trying again.`
          : `ElevenLabs request failed (HTTP ${response.status}) with key "${entry.label}"${detail ? `: ${detail}` : ""}`,
        { status: response.status, keyLabel: entry.label },
      );

      const retryable =
        response.status === 401 ||
        response.status === 402 ||
        response.status === 403 ||
        response.status === 429;
      if (retryable && !pinned) {
        this.restingUntil.set(entry.label, this.now() + this.cooldownMs);
        this.logger.warn(
          `[voice] key ${entry.label} failed (HTTP ${response.status}); resting ${Math.round(this.cooldownMs / 1000)}s`,
        );
        this.nextIndex = (this.indexOf(entry.label) + 1) % this.keys.length;
        if (i < entries.length - 1) continue;
      }
      throw apiError;
    }

    // Unreachable: the loop either returns or throws.
    throw new VoiceApiError("All ElevenLabs API keys failed.", { status: null, keyLabel: null });
  }
}
