import { createHmac } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import {
  createElevenLabsVoice,
  normalizeLanguageCode,
  parseElevenLabsPostCall,
  verifyElevenLabsWebhook,
} from "../../src/lib/voice/elevenlabs";
import { createVoice } from "../../src/lib/voice";
import {
  VoiceApiError,
  VoiceConfigError,
  WebhookVerificationError,
  type AgentConfig,
} from "../../src/lib/voice/types";
import { DEFAULT_VOICE_ID } from "../../src/lib/voice/voices";
import { fakeFetch, jsonResponse, pathOf, type FetchCall } from "./fetch-fake";

const ENV = {
  ELEVENLABS_API_KEYS: "key1:sk_test_one,key2:sk_test_two",
  ELEVENLABS_WEBHOOK_SECRET: "whsec_test_secret",
  TOOL_WEBHOOK_SECRET: "tool-secret-abc",
};

const AGENT_CONFIG: AgentConfig = {
  businessId: "11111111-1111-4111-8111-111111111111",
  name: "Spice Garden",
  systemPrompt: "You are the AI phone receptionist for Spice Garden.",
  firstMessage:
    "Thanks for calling Spice Garden in Sugar Land! This is a BoloLine demo, and I’m the restaurant’s AI assistant. Para español, hable en español.",
  languages: ["en", "hi", "ur", "es", "vi", "zh"],
  primaryLanguage: "es",
  toolBaseUrl: "https://bololine.vercel.app/api/tools",
};

const WEBHOOK_URL = "https://bololine.vercel.app/api/webhooks/elevenlabs";

function rec(value: unknown): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error(`Expected an object, got ${typeof value}`);
  }
  return value as Record<string, unknown>;
}

function arr(value: unknown): unknown[] {
  if (!Array.isArray(value)) throw new Error(`Expected an array, got ${typeof value}`);
  return value;
}

function parseBody(call: FetchCall): Record<string, unknown> {
  return rec(JSON.parse(call.body ?? "{}"));
}

function syncFetch(
  options: {
    webhooks?: unknown;
    webhookListStatus?: number;
    updateStatus?: number;
    failFirstCreate?: boolean;
  } = {},
) {
  return fakeFetch((call) => {
    const path = pathOf(call.url);
    if (call.method === "POST" && path === "/v1/convai/agents/create") {
      if (options.failFirstCreate && call.headers["xi-api-key"] === "sk_test_one") {
        return jsonResponse(401, { detail: { message: "Invalid API key" } });
      }
      return jsonResponse(200, { agent_id: "agent_new_1" });
    }
    if (call.method === "PATCH" && path.startsWith("/v1/convai/agents/")) {
      const id = path.split("/").pop() ?? "";
      if (options.updateStatus && options.updateStatus !== 200) {
        return jsonResponse(options.updateStatus, { detail: { message: "update refused" } });
      }
      return jsonResponse(200, { agent_id: id });
    }
    if (call.method === "GET" && path === "/v1/workspace/webhooks") {
      return jsonResponse(
        options.webhookListStatus ?? 200,
        options.webhooks ?? { webhooks: [] },
      );
    }
    return jsonResponse(404, { detail: `unexpected ${call.method} ${path}` });
  });
}

// ---------------------------------------------------------------------------
// syncAgent: payload and flow
// ---------------------------------------------------------------------------

describe("syncAgent", () => {
  it("creates the agent with tools, languages, data collection, then attaches the matching webhook", async () => {
    const fake = syncFetch({
      webhooks: {
        webhooks: [
          {
            webhook_id: "wh_1",
            webhook_url: WEBHOOK_URL,
            is_disabled: false,
          },
          {
            webhook_id: "wh_other",
            webhook_url: "https://example.com/api/webhooks/other",
            is_disabled: false,
          },
          {
            webhook_id: "wh_disabled",
            webhook_url: "https://bololine.vercel.app/other-path",
            is_disabled: true,
          },
        ],
      },
    });
    const logger = { warn: vi.fn() };
    const voice = createElevenLabsVoice({ env: ENV, fetchImpl: fake.fetchImpl, logger });

    const result = await voice.syncAgent(AGENT_CONFIG);

    expect(result).toEqual({ agentId: "agent_new_1", keyLabel: "key1" });
    expect(fake.calls.map((c) => `${c.method} ${pathOf(c.url)}`)).toEqual([
      "GET /v1/workspace/webhooks",
      "POST /v1/convai/agents/create",
    ]);
    for (const call of fake.calls) expect(call.headers["xi-api-key"]).toBe("sk_test_one");
    expect(logger.warn).not.toHaveBeenCalled();

    // --- create body (written once, with the webhook override included) ---
    const body = parseBody(fake.calls[1]);
    expect(body.name).toBe("Spice Garden");
    const cc = rec(body.conversation_config);
    const agent = rec(cc.agent);
    expect(agent.language).toBe("en");
    expect(agent.first_message).toBe(AGENT_CONFIG.firstMessage);

    const prompt = rec(agent.prompt);
    expect(prompt.prompt).toBe(AGENT_CONFIG.systemPrompt);
    const builtIn = rec(rec(prompt.built_in_tools).language_detection);
    expect(builtIn).toMatchObject({
      type: "system",
      name: "language_detection",
      params: { system_tool_type: "language_detection" },
    });

    expect(rec(cc.tts).voice_id).toBe(DEFAULT_VOICE_ID);
    const presets = rec(cc.language_presets);
    expect(Object.keys(presets).sort()).toEqual(["es", "hi", "ur", "vi", "zh"]);
    for (const code of Object.keys(presets)) {
      expect(rec(rec(rec(presets[code]).overrides).tts).voice_id).toBe(DEFAULT_VOICE_ID);
    }

    const tools = arr(prompt.tools);
    expect(tools.map((t) => rec(t).name)).toEqual([
      "take_message",
      "request_booking",
      "request_order",
    ]);
    for (const rawTool of tools) {
      const tool = rec(rawTool);
      expect(tool.type).toBe("webhook");
      expect(typeof tool.description).toBe("string");
      expect(String(tool.description).length).toBeGreaterThan(10);
      expect(tool.response_timeout_secs).toBe(10);
      const api = rec(tool.api_schema);
      expect(api.url).toBe(`https://bololine.vercel.app/api/tools/${String(tool.name)}`);
      expect(api.method).toBe("POST");
      expect(rec(api.request_headers)["x-bololine-tool-secret"]).toBe("tool-secret-abc");
      const schema = rec(api.request_body_schema);
      expect(schema.type).toBe("object");
      const props = rec(schema.properties);
      // Constant and dynamic fields carry exactly one value source (no description).
      expect(rec(props.business_id).constant_value).toBe(AGENT_CONFIG.businessId);
      expect(rec(props.business_id).description).toBeUndefined();
      expect(rec(props.conversation_id).dynamic_variable).toBe("system__conversation_id");
      expect(rec(props.conversation_id).description).toBeUndefined();
      expect(rec(props.caller_id).dynamic_variable).toBe("system__caller_id");
      expect(rec(props.caller_id).description).toBeUndefined();
      const required = arr(schema.required);
      expect(required).toContain("business_id");
      expect(required).toContain("conversation_id");
    }

    // take_message details
    const takeMessage = rec(tools[0]);
    const tmSchema = rec(rec(takeMessage.api_schema).request_body_schema);
    const tmProps = rec(tmSchema.properties);
    expect(Object.keys(tmProps)).toEqual(
      expect.arrayContaining(["reason", "urgent", "caller_name", "callback_number", "language"]),
    );
    expect(arr(tmSchema.required)).toEqual(["business_id", "conversation_id", "reason"]);
    expect(rec(tmProps.urgent).type).toBe("boolean");
    expect(rec(tmProps.language).enum).toEqual(["en", "hi", "ur", "es", "vi", "zh"]);

    // request_booking details
    const booking = rec(tools[1]);
    const bkSchema = rec(rec(booking.api_schema).request_body_schema);
    expect(arr(bkSchema.required)).toEqual([
      "business_id",
      "conversation_id",
      "caller_name",
      "service",
      "preferred_day",
      "preferred_time",
    ]);
    expect(Object.keys(rec(bkSchema.properties))).toEqual(
      expect.arrayContaining(["service", "preferred_day", "preferred_time", "notes"]),
    );

    // request_order details: items is an array of { name, quantity }
    const order = rec(tools[2]);
    const orderSchema = rec(rec(order.api_schema).request_body_schema);
    const items = rec(rec(orderSchema.properties).items);
    expect(items.type).toBe("array");
    const itemSchema = rec(items.items);
    expect(itemSchema.type).toBe("object");
    expect(Object.keys(rec(itemSchema.properties))).toEqual(["name", "quantity"]);
    expect(arr(itemSchema.required)).toEqual(["name", "quantity"]);
    expect(arr(orderSchema.required)).toEqual([
      "business_id",
      "conversation_id",
      "caller_name",
      "pickup_time",
      "items",
    ]);

    // platform settings and data collection
    const platform = rec(body.platform_settings);
    expect(platform.summary_language).toBe("en");
    const dc = rec(platform.data_collection);
    expect(Object.keys(dc).sort()).toEqual([
      "caller_name",
      "language",
      "outcome",
      "summary_en",
      "urgent",
    ]);
    expect(rec(dc.outcome).enum).toEqual([
      "answered",
      "message",
      "booking",
      "order",
      "hung_up",
      "failed",
    ]);
    expect(rec(dc.language).enum).toEqual(["en", "hi", "ur", "es", "vi", "zh"]);
    expect(rec(dc.urgent).type).toBe("boolean");
    // The webhook override is part of the same create body.
    const override = rec(rec(platform.workspace_overrides).webhooks);
    expect(override.post_call_webhook_id).toBe("wh_1");
    expect(override.events).toEqual(["transcript", "call_initiation_failure"]);
  });

  it("saves the agent without a webhook override when no webhook matches, and warns", async () => {
    const fake = syncFetch({
      webhooks: {
        webhooks: [
          { webhook_id: "wh_other", webhook_url: "https://example.com/hook", is_disabled: false },
        ],
      },
    });
    const warn = vi.fn();
    const voice = createElevenLabsVoice({ env: ENV, fetchImpl: fake.fetchImpl, logger: { warn } });

    const result = await voice.syncAgent(AGENT_CONFIG);

    expect(result).toEqual({ agentId: "agent_new_1", keyLabel: "key1" });
    expect(fake.calls.map((c) => c.method)).toEqual(["GET", "POST"]);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0][0])).toContain("no workspace webhook with URL");
    expect(String(warn.mock.calls[0][0])).toContain(WEBHOOK_URL);
    expect(String(warn.mock.calls[0][0])).toContain("Settings → Webhooks");
    // The create body has no webhook override.
    expect(rec(parseBody(fake.calls[1]).platform_settings).workspace_overrides).toBeUndefined();
  });

  it("ignores a disabled matching webhook", async () => {
    const fake = syncFetch({
      webhooks: {
        webhooks: [{ webhook_id: "wh_off", webhook_url: WEBHOOK_URL, is_disabled: true }],
      },
    });
    const warn = vi.fn();
    const voice = createElevenLabsVoice({ env: ENV, fetchImpl: fake.fetchImpl, logger: { warn } });
    const result = await voice.syncAgent(AGENT_CONFIG);
    expect(result.agentId).toBe("agent_new_1");
    expect(fake.calls.map((c) => c.method)).toEqual(["GET", "POST"]);
    expect(warn).toHaveBeenCalled();
  });

  it("still succeeds when the webhook list call fails (for example missing permission)", async () => {
    const fake = syncFetch({
      webhookListStatus: 403,
      webhooks: { detail: { message: "missing permission webhooks_read" } },
    });
    const warn = vi.fn();
    const voice = createElevenLabsVoice({ env: ENV, fetchImpl: fake.fetchImpl, logger: { warn } });

    const result = await voice.syncAgent(AGENT_CONFIG);

    expect(result).toEqual({ agentId: "agent_new_1", keyLabel: "key1" });
    expect(fake.calls.map((c) => `${c.method} ${pathOf(c.url)}`)).toEqual([
      "GET /v1/workspace/webhooks",
      "POST /v1/convai/agents/create",
    ]);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0][0])).toContain("could not list workspace webhooks");
    expect(String(warn.mock.calls[0][0])).not.toContain("sk_test_one");
  });

  it("updates an existing agent with PATCH, pinned to the key that owns it", async () => {
    const fake = syncFetch();
    const warn = vi.fn();
    const voice = createElevenLabsVoice({ env: ENV, fetchImpl: fake.fetchImpl, logger: { warn } });

    const result = await voice.syncAgent({
      ...AGENT_CONFIG,
      existingAgentId: "agent_old_9",
      existingKeyLabel: "key2",
    });

    expect(result).toEqual({ agentId: "agent_old_9", keyLabel: "key2" });
    expect(fake.calls.map((c) => `${c.method} ${pathOf(c.url)}`)).toEqual([
      "GET /v1/workspace/webhooks",
      "PATCH /v1/convai/agents/agent_old_9",
    ]);
    for (const call of fake.calls) expect(call.headers["xi-api-key"]).toBe("sk_test_two");
    expect(fake.calls.some((c) => pathOf(c.url) === "/v1/convai/agents/create")).toBe(false);
    expect(rec(parseBody(fake.calls[1]).conversation_config).agent).toBeTruthy();
  });

  it("refuses an update when the owning key label is missing, before any network call", async () => {
    const fake = syncFetch();
    const voice = createElevenLabsVoice({
      env: ENV,
      fetchImpl: fake.fetchImpl,
      logger: { warn: vi.fn() },
    });

    const promise = voice.syncAgent({
      ...AGENT_CONFIG,
      existingAgentId: "agent_old_9",
    });

    await expect(promise).rejects.toBeInstanceOf(VoiceConfigError);
    await expect(promise).rejects.toThrow(/voice_agent_key_label/);
    expect(fake.calls).toHaveLength(0);
  });

  it("does not fail over an agent update to another account's key", async () => {
    const fake = syncFetch({ updateStatus: 401 });
    const voice = createElevenLabsVoice({
      env: ENV,
      fetchImpl: fake.fetchImpl,
      logger: { warn: vi.fn() },
    });

    const promise = voice.syncAgent({
      ...AGENT_CONFIG,
      existingAgentId: "agent_old_9",
      existingKeyLabel: "key2",
    });

    await expect(promise).rejects.toBeInstanceOf(VoiceApiError);
    await expect(promise).rejects.toMatchObject({ status: 401, keyLabel: "key2" });
    expect(fake.calls.map((c) => `${c.method} ${pathOf(c.url)}`)).toEqual([
      "GET /v1/workspace/webhooks",
      "PATCH /v1/convai/agents/agent_old_9",
    ]);
    for (const call of fake.calls) expect(call.headers["xi-api-key"]).toBe("sk_test_two");
    await expect(promise).rejects.toThrow(/key "key2"/);
    await expect(promise).rejects.not.toThrow(/sk_test_two/);
  });

  it("pins agent creation to ELEVENLABS_AGENT_KEY and includes the webhook override in the same body", async () => {
    const fake = syncFetch({
      webhooks: { webhooks: [{ webhook_id: "wh_1", webhook_url: WEBHOOK_URL, is_disabled: false }] },
    });
    const voice = createElevenLabsVoice({
      env: { ...ENV, ELEVENLABS_AGENT_KEY: "key2" },
      fetchImpl: fake.fetchImpl,
      logger: { warn: vi.fn() },
    });

    const result = await voice.syncAgent(AGENT_CONFIG);

    expect(result).toEqual({ agentId: "agent_new_1", keyLabel: "key2" });
    expect(fake.calls.map((c) => `${c.method} ${pathOf(c.url)} ${c.headers["xi-api-key"]}`)).toEqual([
      "GET /v1/workspace/webhooks sk_test_two",
      "POST /v1/convai/agents/create sk_test_two",
    ]);
    const override = rec(
      rec(rec(parseBody(fake.calls[1]).platform_settings).workspace_overrides).webhooks,
    );
    expect(override.post_call_webhook_id).toBe("wh_1");
  });

  it("does not fail over a create to another account's key when the agent key fails", async () => {
    const fake = syncFetch({ failFirstCreate: true });
    const warn = vi.fn();
    const voice = createElevenLabsVoice({ env: ENV, fetchImpl: fake.fetchImpl, logger: { warn } });

    const promise = voice.syncAgent(AGENT_CONFIG);

    await expect(promise).rejects.toBeInstanceOf(VoiceApiError);
    await expect(promise).rejects.toMatchObject({ status: 401, keyLabel: "key1" });
    expect(fake.calls.map((c) => `${c.method} ${pathOf(c.url)} ${c.headers["xi-api-key"]}`)).toEqual([
      "GET /v1/workspace/webhooks sk_test_one",
      "POST /v1/convai/agents/create sk_test_one",
    ]);
    expect(fake.calls.some((c) => c.headers["xi-api-key"] === "sk_test_two")).toBe(false);
  });

  it("rejects an ELEVENLABS_AGENT_KEY label that is not configured, before any network call", async () => {
    const fake = syncFetch();
    const voice = createElevenLabsVoice({
      env: { ...ENV, ELEVENLABS_AGENT_KEY: "nope" },
      fetchImpl: fake.fetchImpl,
      logger: { warn: vi.fn() },
    });

    await expect(voice.syncAgent(AGENT_CONFIG)).rejects.toBeInstanceOf(VoiceConfigError);
    await expect(voice.syncAgent(AGENT_CONFIG)).rejects.toThrow(/ELEVENLABS_AGENT_KEY="nope"/);
    expect(fake.calls).toHaveLength(0);
  });

  it("applies ELEVENLABS_VOICE_IDS per language and warns about unknown codes", async () => {
    const fake = syncFetch();
    const warnings: string[] = [];
    const voice = createElevenLabsVoice({
      env: { ...ENV, ELEVENLABS_VOICE_IDS: "en:voiceEN,hi:voiceHI,bad:voiceX" },
      fetchImpl: fake.fetchImpl,
      logger: { warn: (message: unknown) => warnings.push(String(message)) },
    });

    await voice.syncAgent(AGENT_CONFIG);

    const cc = rec(parseBody(fake.calls[1]).conversation_config);
    expect(rec(cc.tts).voice_id).toBe("voiceEN");
    const presets = rec(cc.language_presets);
    expect(rec(rec(rec(presets.hi).overrides).tts).voice_id).toBe("voiceHI");
    expect(rec(rec(rec(presets.es).overrides).tts).voice_id).toBe(DEFAULT_VOICE_ID);
    expect(warnings.some((w) => w.includes('unknown language "bad"'))).toBe(true);
  });

  it("fails before any network call when configuration is missing", async () => {
    // Missing TOOL_WEBHOOK_SECRET
    const fake1 = syncFetch();
    const v1 = createElevenLabsVoice({
      env: { ...ENV, TOOL_WEBHOOK_SECRET: "" },
      fetchImpl: fake1.fetchImpl,
    });
    await expect(v1.syncAgent(AGENT_CONFIG)).rejects.toBeInstanceOf(VoiceConfigError);
    await expect(v1.syncAgent(AGENT_CONFIG)).rejects.toThrow(/TOOL_WEBHOOK_SECRET/);
    expect(fake1.calls).toHaveLength(0);

    // Missing API keys
    const fake2 = syncFetch();
    const v2 = createElevenLabsVoice({
      env: { ELEVENLABS_WEBHOOK_SECRET: ENV.ELEVENLABS_WEBHOOK_SECRET, TOOL_WEBHOOK_SECRET: ENV.TOOL_WEBHOOK_SECRET },
      fetchImpl: fake2.fetchImpl,
    });
    await expect(v2.syncAgent(AGENT_CONFIG)).rejects.toBeInstanceOf(VoiceConfigError);
    await expect(v2.syncAgent(AGENT_CONFIG)).rejects.toThrow(/No ElevenLabs API keys/);
    expect(fake2.calls).toHaveLength(0);

    // Non-HTTPS tool URL
    const fake3 = syncFetch();
    const v3 = createElevenLabsVoice({ env: ENV, fetchImpl: fake3.fetchImpl });
    await expect(
      v3.syncAgent({ ...AGENT_CONFIG, toolBaseUrl: "http://localhost:3000/api/tools" }),
    ).rejects.toThrow(/https:\/\//);
    expect(fake3.calls).toHaveLength(0);
  });
});

describe("voice platform selection", () => {
  it("fails clearly at call time for an unsupported VOICE_PLATFORM", async () => {
    const platform = createVoice("retell", {});
    expect(() => platform.parsePostCall({})).toThrow(VoiceConfigError);
    await expect(platform.syncAgent(AGENT_CONFIG)).rejects.toThrow(/VOICE_PLATFORM="retell"/);
  });
});

// ---------------------------------------------------------------------------
// verifyWebhook
// ---------------------------------------------------------------------------

describe("verifyWebhook", () => {
  const SECRET = "whsec_test_secret";
  const NOW = 1_800_000_000_000;
  const nowSecs = Math.floor(NOW / 1000);
  const rawBody = JSON.stringify({
    type: "post_call_transcription",
    data: { conversation_id: "conv_1", agent_id: "agent_1" },
  });

  function signature(secret: string, body: string, t: number): string {
    const hex = createHmac("sha256", secret).update(`${t}.${body}`).digest("hex");
    return `t=${t},v0=${hex}`;
  }

  function headersFor(body: string, options: { secret?: string; t?: number; header?: string } = {}) {
    const value =
      options.header ?? signature(options.secret ?? SECRET, body, options.t ?? nowSecs);
    return new Headers({ "ElevenLabs-Signature": value });
  }

  it("accepts a correctly signed body and returns the parsed JSON", () => {
    const parsed = verifyElevenLabsWebhook(rawBody, headersFor(rawBody), SECRET, () => NOW);
    expect(parsed).toEqual(JSON.parse(rawBody));
  });

  it("works through the voice object with the env secret and lower-case header names", async () => {
    const voice = createElevenLabsVoice({ env: ENV, now: () => NOW });
    const header = signature(SECRET, rawBody, nowSecs);
    const headers = new Headers({ "elevenlabs-signature": `t=${nowSecs}, v0=${header.split("v0=")[1]}` });
    await expect(voice.verifyWebhook(rawBody, headers)).resolves.toEqual(JSON.parse(rawBody));
  });

  it("rejects a wrong signature", () => {
    const headers = headersFor(rawBody, { secret: "whsec_wrong_secret" });
    expect(() => verifyElevenLabsWebhook(rawBody, headers, SECRET, () => NOW)).toThrow(
      WebhookVerificationError,
    );
    try {
      verifyElevenLabsWebhook(rawBody, headers, SECRET, () => NOW);
    } catch (err) {
      expect((err as WebhookVerificationError).reason).toBe("bad_signature");
    }
  });

  it("rejects a tampered body signed with the old body", () => {
    const headers = headersFor(rawBody);
    expect(() => verifyElevenLabsWebhook(`${rawBody} `, headers, SECRET, () => NOW)).toThrow(
      /signature does not match/,
    );
  });

  it("rejects a timestamp older than 30 minutes and accepts a 29-minute-old one", () => {
    const stale = nowSecs - 31 * 60;
    const staleHeaders = headersFor(rawBody, { t: stale });
    try {
      verifyElevenLabsWebhook(rawBody, staleHeaders, SECRET, () => NOW);
      throw new Error("expected stale timestamp to be rejected");
    } catch (err) {
      expect(err).toBeInstanceOf(WebhookVerificationError);
      expect((err as WebhookVerificationError).reason).toBe("stale_timestamp");
    }

    const fresh = nowSecs - 29 * 60;
    const freshHeaders = headersFor(rawBody, { t: fresh });
    expect(verifyElevenLabsWebhook(rawBody, freshHeaders, SECRET, () => NOW)).toEqual(
      JSON.parse(rawBody),
    );
  });

  it("rejects a missing header", () => {
    try {
      verifyElevenLabsWebhook(rawBody, new Headers(), SECRET, () => NOW);
      throw new Error("expected missing header to be rejected");
    } catch (err) {
      expect((err as WebhookVerificationError).reason).toBe("missing_header");
    }
  });

  it("rejects malformed headers", () => {
    for (const header of ["", "v0=deadbeef", "t=abc,v0=deadbeef", "t=12345", "t=12345,v0=not-hex"]) {
      const headers = new Headers();
      if (header) headers.set("ElevenLabs-Signature", header);
      expect(() => verifyElevenLabsWebhook(rawBody, headers, SECRET, () => NOW)).toThrow(
        WebhookVerificationError,
      );
    }
  });

  it("rejects when the webhook secret is not configured", () => {
    const headers = headersFor(rawBody);
    try {
      verifyElevenLabsWebhook(rawBody, headers, undefined, () => NOW);
      throw new Error("expected missing secret to be rejected");
    } catch (err) {
      expect((err as WebhookVerificationError).reason).toBe("missing_secret");
    }
  });

  it("rejects a correctly signed body that is not valid JSON", () => {
    const body = "this is not json";
    const headers = headersFor(body);
    try {
      verifyElevenLabsWebhook(body, headers, SECRET, () => NOW);
      throw new Error("expected invalid JSON to be rejected");
    } catch (err) {
      expect((err as WebhookVerificationError).reason).toBe("invalid_json");
    }
  });
});

// ---------------------------------------------------------------------------
// parsePostCall
// ---------------------------------------------------------------------------

describe("normalizeLanguageCode", () => {
  it("normalizes region variants and rejects unknown languages", () => {
    expect(normalizeLanguageCode("es")).toBe("es");
    expect(normalizeLanguageCode("es-MX")).toBe("es");
    expect(normalizeLanguageCode("zh_CN")).toBe("zh");
    expect(normalizeLanguageCode("EN")).toBe("en");
    expect(normalizeLanguageCode("ur-PK")).toBe("ur");
    expect(normalizeLanguageCode("fr")).toBeNull();
    expect(normalizeLanguageCode(null)).toBeNull();
    expect(normalizeLanguageCode(42)).toBeNull();
  });
});

describe("parsePostCall", () => {
  const transcription = {
    type: "post_call_transcription",
    event_timestamp: 1790000100,
    data: {
      agent_id: "agent_abc",
      agent_name: "Spice Garden",
      conversation_id: "conv_123",
      status: "done",
      transcript: [
        {
          role: "agent",
          message: "Thanks for calling Spice Garden! This is a BoloLine demo.",
          time_in_call_secs: 0,
        },
        { role: "user", message: "Quiero dos butter chicken para llevar.", time_in_call_secs: 3 },
        { role: "agent", message: "Listo. ¿A qué hora pasa a recogerlos?", time_in_call_secs: 6 },
      ],
      metadata: {
        start_time_unix_secs: 1790000000,
        call_duration_secs: 84,
        main_language: "es",
        cost: 120,
        phone_call: {
          type: "twilio",
          direction: "inbound",
          phone_number_id: "ph_1",
          agent_number: "+12815550100",
          external_number: "+12815550142",
          call_sid: "CA123",
        },
      },
      analysis: {
        transcript_summary: "Caller ordered two butter chicken for pickup at 7:30.",
        call_successful: "success",
        data_collection_results: {
          caller_name: { value: "Priya", rationale: "The caller gave her name." },
          language: { value: "es", rationale: "Spanish." },
          outcome: { value: "order", rationale: "Pickup order taken." },
          summary_en: {
            value: "Priya ordered 2 butter chicken for pickup at 7:30 PM.",
            rationale: "Order details.",
          },
          urgent: { value: false, rationale: "Not urgent." },
        },
      },
    },
  };

  it("normalizes a post_call_transcription payload", () => {
    const call = parseElevenLabsPostCall(transcription);
    expect(call).toEqual({
      kind: "call",
      providerConversationId: "conv_123",
      agentId: "agent_abc",
      callerNumber: "+12815550142",
      calledNumber: "+12815550100",
      callerName: "Priya",
      startedAt: new Date(1790000000 * 1000).toISOString(),
      durationSeconds: 84,
      language: "es",
      outcome: "order",
      summaryEn: "Priya ordered 2 butter chicken for pickup at 7:30 PM.",
      transcript: transcription.data.transcript,
      urgent: false,
    });
  });

  it("reads data collection results matched by result name and normalizes region codes", () => {
    const payload = {
      ...transcription,
      data: {
        ...transcription.data,
        analysis: {
          ...transcription.data.analysis,
          data_collection_results: {
            dc_field_1: { name: "caller_name", value: "Ana" },
            dc_field_2: { name: "language", value: "es-MX" },
            dc_field_3: { name: "outcome", value: "booking" },
            dc_field_4: { name: "summary_en", value: "Ana asked for a Saturday appointment." },
            dc_field_5: { name: "urgent", value: "true" },
          },
        },
      },
    };
    const call = parseElevenLabsPostCall(payload);
    expect(call).toMatchObject({
      kind: "call",
      callerName: "Ana",
      language: "es",
      outcome: "booking",
      summaryEn: "Ana asked for a Saturday appointment.",
      urgent: true,
    });
  });

  it("falls back safely when data collection is missing", () => {
    const payload = {
      type: "post_call_transcription",
      data: {
        conversation_id: "conv_min",
        agent_id: "agent_min",
        transcript: [],
        metadata: {
          start_time_unix_secs: 1790000100,
          call_duration_secs: 12.6,
          main_language: "hi-IN",
        },
        analysis: {
          transcript_summary: "Caller asked for the hours.",
          data_collection_results: {},
        },
      },
    };
    const call = parseElevenLabsPostCall(payload);
    expect(call).toEqual({
      kind: "call",
      providerConversationId: "conv_min",
      agentId: "agent_min",
      callerNumber: null,
      calledNumber: null,
      callerName: null,
      startedAt: new Date(1790000100 * 1000).toISOString(),
      durationSeconds: 13,
      language: "hi",
      outcome: "answered",
      summaryEn: "Caller asked for the hours.",
      transcript: [],
      urgent: false,
    });
  });

  it("defaults missing numbers, outcome and summary when metadata is empty", () => {
    const call = parseElevenLabsPostCall({
      type: "post_call_transcription",
      data: { conversation_id: "c", agent_id: "a" },
    });
    expect(call).toMatchObject({
      kind: "call",
      callerNumber: null,
      startedAt: null,
      durationSeconds: null,
      language: null,
      outcome: "answered",
      summaryEn: null,
      transcript: [],
      urgent: false,
    });
  });

  it("normalizes a call_initiation_failure payload", () => {
    const failure = parseElevenLabsPostCall({
      type: "call_initiation_failure",
      event_timestamp: 1790000200,
      data: {
        agent_id: "agent_x",
        conversation_id: "conv_fail",
        failure_reason: "busy",
        metadata: { type: "twilio", body: {} },
      },
    });
    expect(failure).toEqual({
      kind: "failure",
      providerConversationId: "conv_fail",
      agentId: "agent_x",
      failureReason: "busy",
      callerNumber: null,
      calledNumber: null,
    });
  });

  it("reads the caller and called numbers from call_initiation_failure metadata", () => {
    const twilio = parseElevenLabsPostCall({
      type: "call_initiation_failure",
      data: {
        agent_id: "agent_x",
        conversation_id: "conv_fail_twilio",
        failure_reason: "no-answer",
        metadata: {
          type: "twilio",
          body: { From: "+12815550142", To: "+12815550100", CallStatus: "no-answer" },
        },
      },
    });
    expect(twilio).toMatchObject({
      callerNumber: "+12815550142",
      calledNumber: "+12815550100",
    });

    const sip = parseElevenLabsPostCall({
      type: "call_initiation_failure",
      data: {
        agent_id: "agent_x",
        conversation_id: "conv_fail_sip",
        failure_reason: "busy",
        metadata: {
          type: "sip",
          body: JSON.stringify({ from_number: "+12815550143", to_number: "+12815550101" }),
        },
      },
    });
    expect(sip).toMatchObject({
      callerNumber: "+12815550143",
      calledNumber: "+12815550101",
    });
  });

  it("ignores other event types", () => {
    expect(parseElevenLabsPostCall({ type: "post_call_audio", data: {} })).toEqual({
      kind: "ignored",
      eventType: "post_call_audio",
    });
  });

  it("throws a clear error on invalid payloads", () => {
    expect(() => parseElevenLabsPostCall(null)).toThrow(/Invalid ElevenLabs post-call payload/);
    expect(() => parseElevenLabsPostCall("nope")).toThrow(/Invalid ElevenLabs post-call payload/);
    expect(() => parseElevenLabsPostCall({})).toThrow(/Invalid ElevenLabs post-call payload/);
    expect(() => parseElevenLabsPostCall({ type: 5 })).toThrow(/Invalid ElevenLabs post-call payload/);
    expect(() => parseElevenLabsPostCall({ type: "post_call_transcription" })).toThrow(/missing data/);
    expect(() =>
      parseElevenLabsPostCall({ type: "post_call_transcription", data: { agent_id: "a" } }),
    ).toThrow(/missing conversation_id or agent_id/);
    expect(() =>
      parseElevenLabsPostCall({ type: "call_initiation_failure", data: {} }),
    ).toThrow(/missing conversation_id or agent_id/);
  });
});
