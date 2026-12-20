// ElevenLabs Agents implementation of VoicePlatform.
//
// Shapes verified on Dec 20, 2026 against https://api.elevenlabs.io/openapi.json
// and the docs under https://elevenlabs.io/docs/eleven-agents :
//   POST  /v1/convai/agents/create            -> { agent_id }
//   PATCH /v1/convai/agents/{agent_id}        -> { agent_id, ... }
//   GET   /v1/workspace/webhooks              -> { webhooks: [{ webhook_id, webhook_url, is_disabled }] }
// Agent-level post-call webhooks live in
// platform_settings.workspace_overrides.webhooks { post_call_webhook_id, events }.
//
// No SDK is used: plain fetch plus the key ring in ./keys.

import { createHmac, timingSafeEqual } from "node:crypto";
import { LANGUAGES, type LanguageCode } from "../options";
import { cleanToken, normalizeLanguageCode } from "../text";
import {
  ElevenLabsKeyRing,
  parseApiKeys,
  redactKeyMaterial,
  type Logger,
} from "./keys";

export { normalizeLanguageCode };
import {
  CALL_OUTCOMES,
  VoiceApiError,
  VoiceConfigError,
  WebhookVerificationError,
  type AgentConfig,
  type CallOutcome,
  type NormalizedPostCall,
  type SyncAgentResult,
  type VoicePlatform,
} from "./types";
import { parseVoiceIdOverrides, voiceIdFor, type VoiceOverrides } from "./voices";

const API_BASE_URL = "https://api.elevenlabs.io";
const WEBHOOK_PATH = "/api/webhooks/elevenlabs";
const WEBHOOK_TOLERANCE_MS = 30 * 60 * 1000;
const TOOL_TIMEOUT_SECS = 10;

const LANGUAGE_CODES: LanguageCode[] = LANGUAGES.map((l) => l.code);
const LANGUAGE_ENUM: string[] = [...LANGUAGE_CODES];

// ---------------------------------------------------------------------------
// Agent payload (tools, data collection, config)
// ---------------------------------------------------------------------------

const CALLER_NAME_DESCRIPTION =
  "The caller's name, as the caller said it. Ask for the name before taking a request.";
const CALLBACK_DESCRIPTION =
  "The phone number the caller wants a callback on. Leave empty to use the caller's own number from caller ID.";
const LANGUAGE_DESCRIPTION =
  "The caller's main language: en = English, hi = Hindi, ur = Urdu, es = Spanish, vi = Vietnamese, zh = Mandarin.";
const NOTES_DESCRIPTION = "Anything else the owner should know. Keep it short.";

function textField(description: string) {
  return { type: "string", description };
}

function callbackField() {
  return textField(CALLBACK_DESCRIPTION);
}

function languageField() {
  return { type: "string", enum: LANGUAGE_ENUM, description: LANGUAGE_DESCRIPTION };
}

function notesField() {
  return textField(NOTES_DESCRIPTION);
}

/** The three server tools every agent gets. The system prompt says which to call when. */
export function buildElevenLabsTools(toolBaseUrl: string, businessId: string, toolSecret: string) {
  const base = toolBaseUrl.replace(/\/+$/, "");
  const businessField = { type: "string", constant_value: businessId };
  const conversationField = { type: "string", dynamic_variable: "system__conversation_id" };
  // Filled by ElevenLabs from the phone network (Twilio caller ID); optional in
  // the schema so a web call without a number still works.
  const callerField = { type: "string", dynamic_variable: "system__caller_id" };

  const takeMessage = {
    type: "webhook",
    name: "take_message",
    description:
      "Take a message for the business owner. Use this for any message, and always when the caller asks for a human or says it is urgent (set urgent to true).",
    response_timeout_secs: TOOL_TIMEOUT_SECS,
    api_schema: {
      url: `${base}/take_message`,
      method: "POST",
      request_headers: { "x-bololine-tool-secret": toolSecret },
      request_body_schema: {
        type: "object",
        description: "A message for the business owner.",
        properties: {
          business_id: businessField,
          conversation_id: conversationField,
          caller_id: callerField,
          caller_name: textField(CALLER_NAME_DESCRIPTION),
          callback_number: callbackField(),
          language: languageField(),
          reason: textField("The caller's message for the owner, with the reason for the call, in one or two short sentences."),
          urgent: {
            type: "boolean",
            description:
              "True only if the caller asks for a human or says the matter is urgent. Otherwise false.",
          },
        },
        required: ["business_id", "conversation_id", "reason"],
      },
    },
  };

  const requestBooking = {
    type: "webhook",
    name: "request_booking",
    description:
      "Take a booking or appointment request for the business owner. Tell the caller the business will confirm by text; never say it is booked.",
    response_timeout_secs: TOOL_TIMEOUT_SECS,
    api_schema: {
      url: `${base}/request_booking`,
      method: "POST",
      request_headers: { "x-bololine-tool-secret": toolSecret },
      request_body_schema: {
        type: "object",
        description: "A booking or appointment request for the business owner.",
        properties: {
          business_id: businessField,
          conversation_id: conversationField,
          caller_id: callerField,
          caller_name: textField(CALLER_NAME_DESCRIPTION),
          callback_number: callbackField(),
          language: languageField(),
          service: textField("The service or appointment the caller wants, as the business lists it."),
          preferred_day: textField("The day the caller prefers, as the caller said it."),
          preferred_time: textField("The time of day the caller prefers, as the caller said it."),
          notes: notesField(),
        },
        required: [
          "business_id",
          "conversation_id",
          "caller_name",
          "service",
          "preferred_day",
          "preferred_time",
        ],
      },
    },
  };

  const requestOrder = {
    type: "webhook",
    name: "request_order",
    description:
      "Take a pickup order request for the restaurant owner. The owner confirms every order; never take payment on the phone.",
    response_timeout_secs: TOOL_TIMEOUT_SECS,
    api_schema: {
      url: `${base}/request_order`,
      method: "POST",
      request_headers: { "x-bololine-tool-secret": toolSecret },
      request_body_schema: {
        type: "object",
        description: "A pickup order request for the restaurant owner.",
        properties: {
          business_id: businessField,
          conversation_id: conversationField,
          caller_id: callerField,
          caller_name: textField(CALLER_NAME_DESCRIPTION),
          callback_number: callbackField(),
          language: languageField(),
          pickup_time: textField("When the caller wants to pick up the order, as the caller said it."),
          items: {
            type: "array",
            description: "The items the caller wants to order, each with its name and quantity.",
            items: {
              type: "object",
              properties: {
                name: {
                  type: "string",
                  description: "The item name from the menu, for example Butter Chicken.",
                },
                quantity: {
                  type: "integer",
                  description: "How many of this item, as a whole number, for example 2.",
                },
              },
              required: ["name", "quantity"],
            },
          },
          notes: notesField(),
        },
        required: ["business_id", "conversation_id", "caller_name", "pickup_time", "items"],
      },
    },
  };

  return [takeMessage, requestBooking, requestOrder];
}

/** Post-call data collection fields (keyed by ID, values land in analysis.data_collection_results). */
export function elevenLabsDataCollectionFields() {
  return {
    caller_name: {
      type: "string",
      description: "The caller's name as given on the call. Empty if the caller did not give one.",
    },
    language: {
      type: "string",
      enum: LANGUAGE_ENUM,
      description: "The main language the caller used: en = English, hi = Hindi, ur = Urdu, es = Spanish, vi = Vietnamese, zh = Mandarin.",
    },
    outcome: {
      type: "string",
      enum: [...CALL_OUTCOMES],
      description:
        "How the call ended. message = a message was taken for the owner; booking = a booking or appointment request was taken; order = a pickup order request was taken; answered = questions were answered and no request was taken; hung_up = the caller hung up early; failed = the call failed.",
    },
    summary_en: {
      type: "string",
      description:
        "A one or two sentence summary of the call in English: what the caller wanted and what was agreed.",
    },
    urgent: {
      type: "boolean",
      description:
        "True if the caller asked for a human or said the call was urgent; otherwise false.",
    },
  };
}

export type AgentBodyOptions = {
  toolSecret: string;
  voiceOverrides?: VoiceOverrides;
  /** Workspace webhook id to attach as this agent's post-call webhook override. */
  webhookId?: string | null;
};

/**
 * Build the request body for POST /v1/convai/agents/create and
 * PATCH /v1/convai/agents/{agent_id}. Calls always start in English; the other
 * offered languages get a preset with their own voice and are switched to by
 * the language_detection system tool.
 */
export function buildElevenLabsAgentBody(input: AgentConfig, options: AgentBodyOptions) {
  if (!input.businessId || !input.businessId.trim()) {
    throw new VoiceConfigError("AgentConfig.businessId is required.");
  }
  if (!input.name || !input.name.trim()) {
    throw new VoiceConfigError("AgentConfig.name is required.");
  }
  const toolBaseUrl = input.toolBaseUrl.trim();
  if (!/^https:\/\//i.test(toolBaseUrl)) {
    throw new VoiceConfigError(
      "AgentConfig.toolBaseUrl must be an https:// URL (ElevenLabs must be able to reach it).",
    );
  }
  if (!options.toolSecret || !options.toolSecret.trim()) {
    throw new VoiceConfigError("TOOL_WEBHOOK_SECRET is not set. The server tools need it.");
  }

  const languages: LanguageCode[] = [];
  for (const code of input.languages ?? []) {
    if (LANGUAGE_CODES.includes(code) && !languages.includes(code)) languages.push(code);
  }
  if (
    input.primaryLanguage &&
    LANGUAGE_CODES.includes(input.primaryLanguage) &&
    !languages.includes(input.primaryLanguage)
  ) {
    languages.push(input.primaryLanguage);
  }

  const overrides = options.voiceOverrides ?? {};
  const languagePresets: Record<string, { overrides: { tts: { voice_id: string } } }> = {};
  for (const lang of languages) {
    if (lang === "en") continue;
    languagePresets[lang] = {
      overrides: { tts: { voice_id: voiceIdFor(lang, overrides) } },
    };
  }

  const platformSettings: Record<string, unknown> = {
    summary_language: "en",
    data_collection: elevenLabsDataCollectionFields(),
  };
  if (options.webhookId) {
    platformSettings.workspace_overrides = {
      webhooks: {
        post_call_webhook_id: options.webhookId,
        events: ["transcript", "call_initiation_failure"],
      },
    };
  }

  return {
    name: input.name,
    conversation_config: {
      agent: {
        first_message: input.firstMessage,
        // Calls always start in English; primaryLanguage is offered in the greeting.
        language: "en",
        prompt: {
          prompt: input.systemPrompt,
          tools: buildElevenLabsTools(toolBaseUrl, input.businessId.trim(), options.toolSecret),
          built_in_tools: {
            language_detection: {
              type: "system",
              name: "language_detection",
              params: { system_tool_type: "language_detection" },
            },
          },
        },
      },
      tts: { voice_id: voiceIdFor("en", overrides) },
      language_presets: languagePresets,
    },
    platform_settings: platformSettings,
  };
}

// ---------------------------------------------------------------------------
// Webhook signature verification (matches the official elevenlabs-js SDK)
// ---------------------------------------------------------------------------

/**
 * Verify the ElevenLabs-Signature header and return the parsed JSON body.
 * Header format: t=<unix seconds>,v0=<hex HMAC-SHA256 of "<t>.<rawBody>">.
 * Throws WebhookVerificationError on any problem. Never returns partial data.
 */
export function verifyElevenLabsWebhook(
  rawBody: string,
  headers: Headers,
  secret: string | undefined,
  now: () => number = () => Date.now(),
): unknown {
  const cleanedSecret = secret ? cleanToken(secret) : "";
  if (!cleanedSecret) {
    throw new WebhookVerificationError(
      "missing_secret",
      "ELEVENLABS_WEBHOOK_SECRET is not set; cannot verify the webhook.",
    );
  }
  const header = headers.get("elevenlabs-signature");
  if (!header) {
    throw new WebhookVerificationError("missing_header", "Missing ElevenLabs-Signature header.");
  }

  let timestamp: string | null = null;
  let signature: string | null = null;
  for (const part of header.split(",")) {
    const piece = part.trim();
    if (piece.startsWith("t=") && timestamp === null) timestamp = piece.slice(2).trim();
    else if (piece.startsWith("v0=") && signature === null) signature = piece.slice(3).trim();
  }
  if (
    !timestamp ||
    !/^\d+$/.test(timestamp) ||
    !signature ||
    !/^[0-9a-fA-F]+$/.test(signature)
  ) {
    throw new WebhookVerificationError(
      "malformed_header",
      "The ElevenLabs-Signature header is malformed.",
    );
  }

  const timestampSecs = Number(timestamp);
  if (!Number.isFinite(timestampSecs)) {
    throw new WebhookVerificationError(
      "malformed_header",
      "The ElevenLabs-Signature timestamp is not a number.",
    );
  }
  if (timestampSecs * 1000 < now() - WEBHOOK_TOLERANCE_MS) {
    throw new WebhookVerificationError(
      "stale_timestamp",
      "The webhook timestamp is older than 30 minutes.",
    );
  }

  const expected = createHmac("sha256", cleanedSecret)
    .update(`${timestamp}.${rawBody}`)
    .digest("hex");
  const expectedBuf = Buffer.from(expected, "utf8");
  const providedBuf = Buffer.from(signature.toLowerCase(), "utf8");
  if (
    expectedBuf.length !== providedBuf.length ||
    !timingSafeEqual(expectedBuf, providedBuf)
  ) {
    throw new WebhookVerificationError(
      "bad_signature",
      "The webhook signature does not match the payload.",
    );
  }

  try {
    return JSON.parse(rawBody);
  } catch {
    throw new WebhookVerificationError("invalid_json", "The webhook body is not valid JSON.");
  }
}

// ---------------------------------------------------------------------------
// Post-call payload normalization
// ---------------------------------------------------------------------------

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function pickString(...values: unknown[]): string | null {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return null;
}

function pickFiniteNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

/**
 * Read one data collection result. Current payloads wrap values as
 * { value, name?, rationale? } keyed by field id; older or hand-made fixtures
 * may hold the plain value. Look up by key first, then by the result's name.
 */
function collectionValue(results: Record<string, unknown>, key: string): unknown {
  const direct = results[key];
  if (isRecord(direct) && "value" in direct) return direct.value;
  if (direct !== undefined && !isRecord(direct)) return direct;
  for (const entry of Object.values(results)) {
    if (isRecord(entry) && entry.name === key) return entry.value;
  }
  return undefined;
}

/** Normalize a post_call_transcription or call_initiation_failure webhook body. */
export function parseElevenLabsPostCall(body: unknown): NormalizedPostCall {
  if (!isRecord(body) || typeof body.type !== "string" || !body.type) {
    throw new Error("Invalid ElevenLabs post-call payload: expected an object with a string type.");
  }
  const type = body.type;

  if (type === "call_initiation_failure") {
    const data = isRecord(body.data) ? body.data : {};
    const conversationId = pickString(data.conversation_id);
    const agentId = pickString(data.agent_id);
    if (!conversationId || !agentId) {
      throw new Error(
        "Invalid call_initiation_failure payload: missing conversation_id or agent_id.",
      );
    }
    // Twilio sends the StatusCallback body as metadata.body (From = caller,
    // To = the number called); SIP metadata uses from_number / to_number. The
    // body may arrive as an object or as a JSON string.
    const metadata = isRecord(data.metadata) ? data.metadata : {};
    let providerBody: Record<string, unknown> = {};
    if (isRecord(metadata.body)) providerBody = metadata.body;
    else if (typeof metadata.body === "string") {
      try {
        const parsed: unknown = JSON.parse(metadata.body);
        if (isRecord(parsed)) providerBody = parsed;
      } catch {
        // Not JSON: no phone fields available.
      }
    }
    return {
      kind: "failure",
      providerConversationId: conversationId,
      agentId,
      failureReason: pickString(data.failure_reason),
      callerNumber: pickString(
        providerBody.From,
        providerBody.from_number,
        providerBody.from,
        data.caller_number,
      ),
      calledNumber: pickString(
        providerBody.To,
        providerBody.to_number,
        providerBody.to,
        data.called_number,
      ),
    };
  }

  if (type !== "post_call_transcription") {
    return { kind: "ignored", eventType: type };
  }

  const data = isRecord(body.data) ? body.data : null;
  if (!data) throw new Error("Invalid post_call_transcription payload: missing data.");
  const conversationId = pickString(data.conversation_id);
  const agentId = pickString(data.agent_id);
  if (!conversationId || !agentId) {
    throw new Error(
      "Invalid post_call_transcription payload: missing conversation_id or agent_id.",
    );
  }

  const metadata = isRecord(data.metadata) ? data.metadata : {};
  const phoneCall = isRecord(metadata.phone_call) ? metadata.phone_call : {};
  const analysis = isRecord(data.analysis) ? data.analysis : {};
  const results = isRecord(analysis.data_collection_results)
    ? analysis.data_collection_results
    : {};
  const initiation = isRecord(data.conversation_initiation_client_data)
    ? data.conversation_initiation_client_data
    : {};
  const override = isRecord(initiation.conversation_config_override)
    ? initiation.conversation_config_override
    : {};
  const overrideAgent = isRecord(override.agent) ? override.agent : {};

  const callerNumber = pickString(
    phoneCall.external_number,
    phoneCall.caller_number,
    phoneCall.from_number,
    data.caller_number,
  );
  // For an inbound Twilio call, phone_call.agent_number is the BoloLine number.
  const calledNumber = pickString(
    phoneCall.agent_number,
    phoneCall.called_number,
    data.called_number,
  );

  const startSecs = pickFiniteNumber(metadata.start_time_unix_secs);
  const durationSecs = pickFiniteNumber(metadata.call_duration_secs);

  const language =
    normalizeLanguageCode(collectionValue(results, "language")) ??
    normalizeLanguageCode(metadata.main_language) ??
    normalizeLanguageCode(overrideAgent.language);

  const rawOutcome = collectionValue(results, "outcome");
  const outcome: CallOutcome =
    typeof rawOutcome === "string" && (CALL_OUTCOMES as readonly string[]).includes(rawOutcome.trim())
      ? (rawOutcome.trim() as CallOutcome)
      : "answered";

  const rawUrgent = collectionValue(results, "urgent");
  const urgent =
    rawUrgent === true ||
    (typeof rawUrgent === "string" && rawUrgent.trim().toLowerCase() === "true");

  const transcript = Array.isArray(data.transcript) ? data.transcript : [];

  return {
    kind: "call",
    providerConversationId: conversationId,
    agentId,
    callerNumber,
    calledNumber,
    callerName: pickString(collectionValue(results, "caller_name")),
    startedAt: startSecs !== null ? new Date(startSecs * 1000).toISOString() : null,
    durationSeconds: durationSecs !== null ? Math.max(0, Math.round(durationSecs)) : null,
    language,
    outcome,
    summaryEn: pickString(collectionValue(results, "summary_en"), analysis.transcript_summary),
    transcript,
    urgent,
  };
}

// ---------------------------------------------------------------------------
// VoicePlatform implementation
// ---------------------------------------------------------------------------

function postCallWebhookUrl(toolBaseUrl: string): string {
  let parsed: URL;
  try {
    parsed = new URL(toolBaseUrl);
  } catch {
    throw new VoiceConfigError("AgentConfig.toolBaseUrl must be a valid URL.");
  }
  return `${parsed.origin}${WEBHOOK_PATH}`;
}

function samePath(a: string, b: string): boolean {
  try {
    const pa = new URL(a).pathname.replace(/\/+$/, "");
    const pb = new URL(b).pathname.replace(/\/+$/, "");
    return pa === pb;
  } catch {
    return false;
  }
}

function redactWithEnv(text: string, env: Record<string, string | undefined>): string {
  try {
    return redactKeyMaterial(text, parseApiKeys(env));
  } catch {
    return text;
  }
}

export type ElevenLabsVoiceOptions = {
  env?: Record<string, string | undefined>;
  fetchImpl?: typeof fetch;
  now?: () => number;
  cooldownMs?: number;
  logger?: Logger;
};

export function createElevenLabsVoice(options: ElevenLabsVoiceOptions = {}): VoicePlatform {
  const env = options.env ?? process.env;
  const now = options.now ?? (() => Date.now());
  const logger: Logger = options.logger ?? console;

  let ring: ElevenLabsKeyRing | null = null;
  const getRing = (): ElevenLabsKeyRing => {
    if (!ring) {
      ring = new ElevenLabsKeyRing({
        keys: parseApiKeys(env),
        fetchImpl: options.fetchImpl,
        now,
        cooldownMs: options.cooldownMs,
        baseUrl: API_BASE_URL,
        logger,
      });
    }
    return ring;
  };

  return {
    async syncAgent(input: AgentConfig): Promise<SyncAgentResult> {
      const toolSecret = cleanToken(env.TOOL_WEBHOOK_SECRET ?? "");
      if (!toolSecret) {
        throw new VoiceConfigError(
          "TOOL_WEBHOOK_SECRET is not set. The server tools need it to authenticate.",
        );
      }
      const voiceOverrides = parseVoiceIdOverrides(env.ELEVENLABS_VOICE_IDS, logger);
      const webhookUrl = postCallWebhookUrl(input.toolBaseUrl);
      // Validate the config (https URL, name, business id) before any network call.
      buildElevenLabsAgentBody(input, { toolSecret, voiceOverrides });
      const keys = getRing();
      const labels = keys.labels();

      // Which key owns the agent. Each key may belong to a different ElevenLabs
      // account, so agents stay in one account: the stored label for updates,
      // or ELEVENLABS_AGENT_KEY (default: the first key) for a new agent. Agent
      // writes are never rotated to another account.
      let ownerLabel: string;
      if (input.existingAgentId) {
        if (!input.existingKeyLabel) {
          throw new VoiceConfigError(
            `Agent ${input.existingAgentId} exists but the key label that owns it is not saved. Set phone_numbers.voice_agent_key_label to the label that created it, then run the sync again.`,
          );
        }
        ownerLabel = input.existingKeyLabel;
      } else {
        const configured = cleanToken(env.ELEVENLABS_AGENT_KEY ?? "");
        ownerLabel = configured || labels[0];
        if (!labels.includes(ownerLabel)) {
          throw new VoiceConfigError(
            `ELEVENLABS_AGENT_KEY="${ownerLabel}" is not a key label in ELEVENLABS_API_KEYS (labels: ${labels.join(", ")}).`,
          );
        }
      }

      // Find the workspace webhook in the agent's account first, so the agent
      // is written once with its final config. Best effort: when the list
      // call fails (for example the key lacks permission) or no webhook
      // matches, the agent is still saved without the override.
      let webhookId: string | null = null;
      try {
        const list = await keys.requestJson<{ webhooks?: unknown }>("/v1/workspace/webhooks", {
          pinnedLabel: ownerLabel,
        });
        const webhooks =
          isRecord(list.data) && Array.isArray(list.data.webhooks) ? list.data.webhooks : [];
        const match = webhooks.find((entry) => {
          if (!isRecord(entry) || entry.is_disabled === true) return false;
          const url = pickString(entry.webhook_url);
          return url !== null && samePath(url, webhookUrl);
        });
        webhookId = isRecord(match) ? pickString(match.webhook_id) : null;
        if (!webhookId) {
          logger.warn(
            `[voice] no workspace webhook with URL ${webhookUrl} was found for key "${ownerLabel}". In the ElevenLabs dashboard for that account open Settings → Webhooks, create a webhook with that URL, copy its signing secret into ELEVENLABS_WEBHOOK_SECRET (Vercel and .env.local), then run the sync again. The agent is saved now, but finished calls will not reach the webhook until this is done.`,
          );
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        logger.warn(
          `[voice] could not list workspace webhooks with key "${ownerLabel}": ${redactWithEnv(message, env)}. The agent is saved without a webhook override; create the webhook in that account and run the sync again.`,
        );
      }

      const body = buildElevenLabsAgentBody(input, { toolSecret, voiceOverrides, webhookId });

      // Create or update the agent with the owning key only.
      if (input.existingAgentId) {
        const res = await keys.requestJson<{ agent_id?: unknown }>(
          `/v1/convai/agents/${encodeURIComponent(input.existingAgentId)}`,
          { method: "PATCH", body, pinnedLabel: ownerLabel },
        );
        return {
          agentId: pickString(res.data?.agent_id) ?? input.existingAgentId,
          keyLabel: res.keyLabel,
        };
      }

      const res = await keys.requestJson<{ agent_id?: unknown }>("/v1/convai/agents/create", {
        method: "POST",
        body,
        pinnedLabel: ownerLabel,
      });
      const created = pickString(res.data?.agent_id);
      if (!created) {
        throw new VoiceApiError("ElevenLabs did not return an agent_id for the new agent.", {
          status: res.status,
          keyLabel: res.keyLabel,
        });
      }
      return { agentId: created, keyLabel: res.keyLabel };
    },

    async verifyWebhook(rawBody: string, headers: Headers): Promise<unknown> {
      return verifyElevenLabsWebhook(rawBody, headers, env.ELEVENLABS_WEBHOOK_SECRET, now);
    },

    parsePostCall(body: unknown): NormalizedPostCall {
      return parseElevenLabsPostCall(body);
    },
  };
}
