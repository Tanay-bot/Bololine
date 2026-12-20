// Shared types for the voice layer. This is the only contract the rest of the
// app (webhook route, tools route, sync script, dashboard) uses; no other file
// should know about ElevenLabs request or response shapes.

import type { LanguageCode } from "../options";

/** The values allowed in `calls.outcome`. */
export type CallOutcome = "answered" | "message" | "booking" | "order" | "hung_up" | "failed";

export const CALL_OUTCOMES: readonly CallOutcome[] = [
  "answered",
  "message",
  "booking",
  "order",
  "hung_up",
  "failed",
];

export type AgentConfig = {
  businessId: string;
  name: string;
  /** Built by buildPrompt(). */
  systemPrompt: string;
  /** English greeting naming the business and offering its main other language. */
  firstMessage: string;
  /** From businesses.offered_languages. */
  languages: LanguageCode[];
  /** The business's main other language (for example "es" for Spice Garden). */
  primaryLanguage: LanguageCode;
  /** Public base URL of the server tools, e.g. https://bololine.vercel.app/api/tools */
  toolBaseUrl: string;
  /** Set when updating an existing agent instead of creating a new one. */
  existingAgentId?: string;
  /** Key label that owns the agent. Required for updates when known (pinned). */
  existingKeyLabel?: string;
};

export type SyncAgentResult = {
  agentId: string;
  /** Label of the API key used (never key material). Save this beside the agent id. */
  keyLabel: string;
};

export type NormalizedCall = {
  kind: "call";
  providerConversationId: string;
  agentId: string;
  /** The caller's number (phone_call.external_number for inbound calls). */
  callerNumber: string | null;
  /** The BoloLine number that was called (phone_call.agent_number), when sent. */
  calledNumber: string | null;
  callerName: string | null;
  /** ISO 8601 timestamp, or null when the provider did not send one. */
  startedAt: string | null;
  durationSeconds: number | null;
  language: LanguageCode | null;
  outcome: CallOutcome;
  summaryEn: string | null;
  transcript: unknown;
  urgent: boolean;
};

export type NormalizedFailure = {
  kind: "failure";
  providerConversationId: string;
  agentId: string;
  failureReason: string | null;
  /** The caller's number when the provider sent it (Twilio From / SIP from_number). */
  callerNumber: string | null;
  /** The BoloLine number that was called (Twilio To / SIP to_number), when sent. */
  calledNumber: string | null;
};

export type NormalizedPostCall =
  | NormalizedCall
  | NormalizedFailure
  | { kind: "ignored"; eventType: string };

export interface VoicePlatform {
  /** Create or update the agent for a business; returns the provider's agent id. */
  syncAgent(input: AgentConfig): Promise<SyncAgentResult>;
  /** Verify a webhook request. Returns the parsed body or throws WebhookVerificationError. */
  verifyWebhook(rawBody: string, headers: Headers): Promise<unknown>;
  /** Normalize a post-call payload into our Call shape. */
  parsePostCall(body: unknown): NormalizedPostCall;
}

/** Bad or missing configuration (no API keys, missing tool secret, bad URL). */
export class VoiceConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "VoiceConfigError";
  }
}

/** An ElevenLabs API call failed. Messages never contain key material. */
export class VoiceApiError extends Error {
  readonly status: number | null;
  readonly keyLabel: string | null;

  constructor(message: string, options: { status?: number | null; keyLabel?: string | null } = {}) {
    super(message);
    this.name = "VoiceApiError";
    this.status = options.status ?? null;
    this.keyLabel = options.keyLabel ?? null;
  }
}

export type WebhookFailureReason =
  | "missing_secret"
  | "missing_header"
  | "malformed_header"
  | "stale_timestamp"
  | "bad_signature"
  | "invalid_json";

/** A webhook request failed signature verification or could not be parsed. */
export class WebhookVerificationError extends Error {
  readonly reason: WebhookFailureReason;

  constructor(reason: WebhookFailureReason, message: string) {
    super(message);
    this.name = "WebhookVerificationError";
    this.reason = reason;
  }
}
