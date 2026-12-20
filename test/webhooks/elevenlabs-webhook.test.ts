import { createHmac } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import { createElevenLabsVoice } from "../../src/lib/voice/elevenlabs";
import { createPostCallWebhookHandler } from "../../src/lib/webhooks/post-call";
import { createFakeDb, type Row } from "../helpers/fake-supabase";

// ---------------------------------------------------------------------------
// Constants and fixtures
// ---------------------------------------------------------------------------

const NOW = 1_800_000_000_000;
const nowSecs = Math.floor(NOW / 1000);
const SECRET = "whsec_test_secret";
const BIZ_ID = "11111111-1111-4111-8111-111111111111";
const OTHER_BIZ = "22222222-2222-4222-8222-222222222222";
const AGENT_ID = "agent_abc";
const BOLOLINE_NUMBER = "+12815550100";
const CALLER = "+12815550142";
const CONV = "conv_123";

const PHONE_ROW: Row = {
  id: "phone_1",
  business_id: BIZ_ID,
  e164_number: BOLOLINE_NUMBER,
  voice_agent_id: AGENT_ID,
};

function createLogger() {
  return { warn: vi.fn(), error: vi.fn() };
}

function logged(spy: { mock: { calls: unknown[][] } }): string {
  return spy.mock.calls
    .flat()
    .map((part) => String(part))
    .join("\n");
}

function sign(body: string, t: number = nowSecs, secret: string = SECRET): string {
  const hex = createHmac("sha256", secret).update(`${t}.${body}`).digest("hex");
  return `t=${t},v0=${hex}`;
}

function requestFor(
  payload: unknown,
  options: { t?: number; secret?: string; signature?: string | null; body?: string } = {},
): Request {
  const raw = options.body ?? JSON.stringify(payload);
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (options.signature !== null) {
    headers["elevenlabs-signature"] =
      options.signature ?? sign(raw, options.t ?? nowSecs, options.secret ?? SECRET);
  }
  return new Request("https://bololine.vercel.app/api/webhooks/elevenlabs", {
    method: "POST",
    headers,
    body: raw,
  });
}

function transcriptionPayload(
  overrides: {
    conversationId?: string;
    agentId?: string;
    outcome?: string;
    summary?: string;
    duration?: number;
    caller?: string | null;
    agentNumber?: string | null;
  } = {},
) {
  const results: Record<string, unknown> = {
    caller_name: { value: "Priya", rationale: "The caller gave her name." },
    language: { value: "es", rationale: "Spanish." },
    outcome: { value: overrides.outcome ?? "order", rationale: "How the call ended." },
    summary_en: {
      value:
        overrides.summary ?? "Priya ordered 2 butter chicken for pickup at 7:30 PM.",
      rationale: "Order details.",
    },
    urgent: { value: false, rationale: "Not urgent." },
  };
  return {
    type: "post_call_transcription",
    event_timestamp: 1790000100,
    data: {
      agent_id: overrides.agentId ?? AGENT_ID,
      agent_name: "Spice Garden",
      conversation_id: overrides.conversationId ?? CONV,
      status: "done",
      transcript: [
        {
          role: "agent",
          message: "Thanks for calling Spice Garden! This is a BoloLine demo.",
          time_in_call_secs: 0,
        },
        {
          role: "user",
          message: "Quiero dos butter chicken para llevar.",
          time_in_call_secs: 3,
        },
      ],
      metadata: {
        start_time_unix_secs: 1790000000,
        call_duration_secs: overrides.duration ?? 84,
        main_language: "es",
        phone_call: {
          type: "twilio",
          direction: "inbound",
          phone_number_id: "ph_1",
          agent_number:
            overrides.agentNumber === undefined ? BOLOLINE_NUMBER : overrides.agentNumber,
          external_number: overrides.caller === undefined ? CALLER : overrides.caller,
          call_sid: "CA123",
        },
      },
      analysis: {
        transcript_summary: "Caller wants pickup.",
        data_collection_results: results,
      },
    },
  };
}

function failurePayload(
  overrides: {
    conversationId?: string;
    agentId?: string;
    failureReason?: string | null;
    metadata?: unknown;
  } = {},
) {
  const data: Record<string, unknown> = {
    agent_id: overrides.agentId ?? AGENT_ID,
    conversation_id: overrides.conversationId ?? "conv_fail",
  };
  if (overrides.failureReason !== null) data.failure_reason = overrides.failureReason ?? "busy";
  if (overrides.metadata !== undefined) data.metadata = overrides.metadata;
  return { type: "call_initiation_failure", event_timestamp: 1790000200, data };
}

function setup(
  options: {
    phoneNumbers?: Row[];
    requests?: Row[];
    calls?: Row[];
    withDb?: boolean;
    webhookSecret?: string | undefined;
  } = {},
) {
  const db = createFakeDb({
    phone_numbers: options.phoneNumbers,
    requests: options.requests,
    calls: options.calls,
  });
  const logger = createLogger();
  const getDb = vi.fn(() =>
    options.withDb === false ? null : (db.client as unknown as SupabaseClient),
  );
  const env: Record<string, string | undefined> = {
    ELEVENLABS_API_KEYS: "key1:sk_test",
  };
  if (!("webhookSecret" in options) || options.webhookSecret !== undefined) {
    env.ELEVENLABS_WEBHOOK_SECRET =
      "webhookSecret" in options ? options.webhookSecret : SECRET;
  }
  const voice = createElevenLabsVoice({ env, now: () => NOW });
  const handler = createPostCallWebhookHandler({ voice, getDb, logger });
  return { db, logger, getDb, handler };
}

async function readJson(response: Response): Promise<Record<string, unknown>> {
  return (await response.json()) as Record<string, unknown>;
}

// ---------------------------------------------------------------------------
// post_call_transcription
// ---------------------------------------------------------------------------

describe("ElevenLabs post-call webhook: post_call_transcription", () => {
  it("records a signed call, links its requests and fills a missing callback number", async () => {
    const { db, logger, handler } = setup({
      phoneNumbers: [PHONE_ROW],
      requests: [
        {
          id: "req_order",
          business_id: BIZ_ID,
          provider_conversation_id: CONV,
          kind: "order",
          callback_number: null,
          call_id: null,
        },
        {
          id: "req_msg",
          business_id: BIZ_ID,
          provider_conversation_id: CONV,
          kind: "message",
          callback_number: "+12815550999",
          call_id: null,
        },
        {
          id: "req_other_business",
          business_id: OTHER_BIZ,
          provider_conversation_id: CONV,
          kind: "order",
          callback_number: null,
          call_id: null,
        },
      ],
    });
    const payload = transcriptionPayload();

    const res = await handler(requestFor(payload));

    expect(res.status).toBe(200);
    const body = await readJson(res);
    expect(body.ok).toBe(true);
    expect(body.outcome).toBe("order");
    expect(db.state.calls).toHaveLength(1);
    const call = db.state.calls[0];
    expect(body.call_id).toBe(call.id);
    expect(call).toMatchObject({
      business_id: BIZ_ID,
      provider_conversation_id: CONV,
      caller_number: CALLER,
      started_at: new Date(1790000000 * 1000).toISOString(),
      duration_seconds: 84,
      language: "es",
      outcome: "order",
      summary_en: "Priya ordered 2 butter chicken for pickup at 7:30 PM.",
    });
    expect(call.transcript).toEqual(payload.data.transcript);

    const order = db.state.requests.find((row) => row.id === "req_order");
    const message = db.state.requests.find((row) => row.id === "req_msg");
    const foreign = db.state.requests.find((row) => row.id === "req_other_business");
    expect(order?.call_id).toBe(call.id);
    expect(order?.callback_number).toBe(CALLER);
    expect(message?.call_id).toBe(call.id);
    expect(message?.callback_number).toBe("+12815550999");
    // Another business's request with the same conversation id is untouched.
    expect(foreign?.call_id).toBeNull();
    expect(foreign?.callback_number).toBeNull();

    expect(logger.warn).not.toHaveBeenCalled();
    expect(logger.error).not.toHaveBeenCalled();
    // The response never echoes the transcript or caller details.
    expect(JSON.stringify(body)).not.toContain("Priya");
  });

  it("handles a replayed webhook without a duplicate row, and updates on a changed payload", async () => {
    const { db, handler } = setup({
      phoneNumbers: [PHONE_ROW],
      requests: [
        {
          id: "req_order",
          business_id: BIZ_ID,
          provider_conversation_id: CONV,
          kind: "order",
          callback_number: null,
          call_id: null,
        },
      ],
    });
    const payload = transcriptionPayload();

    const first = await handler(requestFor(payload));
    expect(first.status).toBe(200);
    const firstBody = await readJson(first);
    const callId = db.state.calls[0].id;
    expect(firstBody.call_id).toBe(callId);

    // Exact replay: same row, same link, same callback number.
    const replay = await handler(requestFor(payload));
    expect(replay.status).toBe(200);
    expect((await readJson(replay)).call_id).toBe(callId);
    expect(db.state.calls).toHaveLength(1);
    expect(db.state.requests).toHaveLength(1);
    expect(db.state.requests[0].call_id).toBe(callId);
    expect(db.state.requests[0].callback_number).toBe(CALLER);

    // A later delivery for the same conversation (for example a corrected
    // summary) updates the same row instead of adding a second one.
    const changed = transcriptionPayload({ summary: "Priya ordered butter chicken for pickup.", duration: 90 });
    const updated = await handler(requestFor(changed));
    expect(updated.status).toBe(200);
    expect((await readJson(updated)).call_id).toBe(callId);
    expect(db.state.calls).toHaveLength(1);
    expect(db.state.calls[0]).toMatchObject({
      id: callId,
      duration_seconds: 90,
      summary_en: "Priya ordered butter chicken for pickup.",
    });
  });

  it("takes the outcome from linked requests, with order > booking > message, else data collection", async () => {
    const cases: { conv: string; outcome: string; kinds: string[]; expected: string }[] = [
      { conv: "conv_booking", outcome: "answered", kinds: ["message", "booking"], expected: "booking" },
      {
        conv: "conv_order",
        outcome: "answered",
        kinds: ["booking", "order", "message"],
        expected: "order",
      },
      { conv: "conv_message", outcome: "answered", kinds: ["message"], expected: "message" },
      { conv: "conv_hung_up", outcome: "hung_up", kinds: [], expected: "hung_up" },
      { conv: "conv_order_no_row", outcome: "order", kinds: [], expected: "order" },
    ];

    for (const testCase of cases) {
      const { db, handler } = setup({
        phoneNumbers: [PHONE_ROW],
        requests: testCase.kinds.map((kind, index) => ({
          id: `${testCase.conv}_req_${index}`,
          business_id: BIZ_ID,
          provider_conversation_id: testCase.conv,
          kind,
          callback_number: null,
          call_id: null,
        })),
      });

      const res = await handler(
        requestFor(transcriptionPayload({ conversationId: testCase.conv, outcome: testCase.outcome })),
      );

      expect(res.status, testCase.conv).toBe(200);
      expect(db.state.calls[0].outcome, testCase.conv).toBe(testCase.expected);
      if (testCase.kinds.length > 0) {
        expect(db.state.requests.every((row) => row.call_id === db.state.calls[0].id)).toBe(true);
      }
    }
  });

  it("resolves the business from the phone row's agent id", async () => {
    const { db, handler } = setup({
      phoneNumbers: [
        {
          id: "phone_other",
          business_id: OTHER_BIZ,
          e164_number: "+12815550101",
          voice_agent_id: "agent_other",
        },
        PHONE_ROW,
      ],
    });

    const res = await handler(requestFor(transcriptionPayload()));

    expect(res.status).toBe(200);
    expect(db.state.calls[0].business_id).toBe(BIZ_ID);
  });

  it("falls back to the called number when the agent id is not saved on a phone row", async () => {
    // The agent id is not in phone_numbers, but the called number is.
    const first = setup({
      phoneNumbers: [
        {
          id: "phone_other",
          business_id: OTHER_BIZ,
          e164_number: "+12815550102",
          voice_agent_id: "agent_other",
        },
        {
          id: "phone_demo",
          business_id: BIZ_ID,
          e164_number: BOLOLINE_NUMBER,
          voice_agent_id: "agent_not_synced_yet",
        },
      ],
    });
    const res = await first.handler(
      requestFor(transcriptionPayload({ agentId: "agent_brand_new" })),
    );
    expect(res.status).toBe(200);
    expect(first.db.state.calls).toHaveLength(1);
    expect(first.db.state.calls[0].business_id).toBe(BIZ_ID);

    // A phone row matched by agent id but not assigned to a business yet also
    // falls through to the called-number lookup.
    const second = setup({
      phoneNumbers: [
        {
          id: "phone_unassigned",
          business_id: null,
          e164_number: "+12815550199",
          voice_agent_id: AGENT_ID,
        },
        {
          id: "phone_demo",
          business_id: BIZ_ID,
          e164_number: BOLOLINE_NUMBER,
          voice_agent_id: "agent_other",
        },
      ],
    });
    const res2 = await second.handler(requestFor(transcriptionPayload()));
    expect(res2.status).toBe(200);
    expect(second.db.state.calls[0].business_id).toBe(BIZ_ID);
  });

  it("fills a missing request language from the call language and keeps one that is set", async () => {
    const { db, handler } = setup({
      phoneNumbers: [PHONE_ROW],
      requests: [
        {
          id: "req_no_lang",
          business_id: BIZ_ID,
          provider_conversation_id: CONV,
          kind: "order",
          callback_number: CALLER,
          language: null,
          call_id: null,
        },
        {
          id: "req_hi",
          business_id: BIZ_ID,
          provider_conversation_id: CONV,
          kind: "message",
          callback_number: CALLER,
          language: "hi",
          call_id: null,
        },
      ],
    });

    // The payload's data collection language is "es".
    const res = await handler(requestFor(transcriptionPayload()));

    expect(res.status).toBe(200);
    expect(db.state.requests.find((row) => row.id === "req_no_lang")?.language).toBe("es");
    expect(db.state.requests.find((row) => row.id === "req_hi")?.language).toBe("hi");
  });

  it("acknowledges a call for an unknown agent or number without saving anything", async () => {
    const { db, logger, handler } = setup({ phoneNumbers: [] });

    const res = await handler(requestFor(transcriptionPayload()));

    expect(res.status).toBe(200);
    expect(await readJson(res)).toEqual({ ok: true, ignored: "unknown_agent" });
    expect(db.state.calls).toHaveLength(0);
    expect(db.ops.every((op) => op === "select phone_numbers")).toBe(true);
    expect(logged(logger.warn)).toContain(`no business for agent ${AGENT_ID}`);
    expect(logged(logger.warn)).not.toContain(SECRET);
  });
});

// ---------------------------------------------------------------------------
// call_initiation_failure
// ---------------------------------------------------------------------------

describe("ElevenLabs post-call webhook: call_initiation_failure", () => {
  const twilioMetadata = { type: "twilio", body: { From: CALLER, To: BOLOLINE_NUMBER } };

  it("records a failed call with the caller number and reason, and is idempotent on replay", async () => {
    const { db, logger, handler } = setup({ phoneNumbers: [PHONE_ROW] });
    const payload = failurePayload({ failureReason: "busy", metadata: twilioMetadata });

    const res = await handler(requestFor(payload));

    expect(res.status).toBe(200);
    expect(await readJson(res)).toEqual({ ok: true, failed: true });
    expect(db.state.calls).toHaveLength(1);
    expect(db.state.calls[0]).toMatchObject({
      business_id: BIZ_ID,
      provider_conversation_id: "conv_fail",
      caller_number: CALLER,
      outcome: "failed",
      summary_en: "Call failed before it connected (busy).",
    });
    expect(db.state.calls[0].transcript).toBeUndefined();

    const replay = await handler(requestFor(payload));
    expect(replay.status).toBe(200);
    expect(db.state.calls).toHaveLength(1);
    expect(logger.error).not.toHaveBeenCalled();
  });

  it("writes a plain summary when the failure reason is missing", async () => {
    const { db, handler } = setup({ phoneNumbers: [PHONE_ROW] });

    const res = await handler(
      requestFor(
        failurePayload({
          conversationId: "conv_fail_plain",
          failureReason: null,
          metadata: { type: "twilio", body: {} },
        }),
      ),
    );

    expect(res.status).toBe(200);
    expect(db.state.calls[0]).toMatchObject({
      provider_conversation_id: "conv_fail_plain",
      caller_number: null,
      outcome: "failed",
      summary_en: "Call failed before it connected.",
    });
  });

  it("never overwrites an existing call row for the same conversation", async () => {
    const { db, handler } = setup({
      phoneNumbers: [PHONE_ROW],
      calls: [
        {
          id: "existing_call",
          business_id: BIZ_ID,
          provider_conversation_id: "conv_fail_existing",
          caller_number: CALLER,
          outcome: "answered",
          summary_en: "Already saved.",
        },
      ],
    });

    const res = await handler(
      requestFor(
        failurePayload({
          conversationId: "conv_fail_existing",
          failureReason: "unknown",
          metadata: { type: "twilio", body: {} },
        }),
      ),
    );

    expect(res.status).toBe(200);
    expect(db.state.calls).toHaveLength(1);
    expect(db.state.calls[0]).toMatchObject({
      id: "existing_call",
      outcome: "answered",
      summary_en: "Already saved.",
    });
  });

  it("resolves the business by the called number in the failure metadata when needed", async () => {
    const { db, handler } = setup({
      phoneNumbers: [
        {
          id: "phone_demo",
          business_id: BIZ_ID,
          e164_number: BOLOLINE_NUMBER,
          voice_agent_id: "agent_not_synced_yet",
        },
      ],
    });

    const res = await handler(
      requestFor(
        failurePayload({
          agentId: "agent_brand_new",
          conversationId: "conv_fail_number",
          metadata: twilioMetadata,
        }),
      ),
    );

    expect(res.status).toBe(200);
    expect(db.state.calls).toHaveLength(1);
    expect(db.state.calls[0]).toMatchObject({
      business_id: BIZ_ID,
      provider_conversation_id: "conv_fail_number",
      outcome: "failed",
    });
  });

  it("acknowledges a failure for an unknown agent without saving anything", async () => {
    const { db, logger, handler } = setup({ phoneNumbers: [] });

    const res = await handler(requestFor(failurePayload({ metadata: twilioMetadata })));

    expect(res.status).toBe(200);
    expect(await readJson(res)).toEqual({ ok: true, ignored: "unknown_agent" });
    expect(db.state.calls).toHaveLength(0);
    expect(logged(logger.warn)).toContain("failure ignored");
  });
});

// ---------------------------------------------------------------------------
// Signature checks and ignored events
// ---------------------------------------------------------------------------

describe("ElevenLabs post-call webhook: verification and bad input", () => {
  it("rejects a bad signature with 401 and touches nothing", async () => {
    const { db, getDb, logger, handler } = setup({ phoneNumbers: [PHONE_ROW] });

    const res = await handler(requestFor(transcriptionPayload(), { secret: "whsec_wrong" }));

    expect(res.status).toBe(401);
    expect(await readJson(res)).toEqual({ ok: false, error: "bad_signature" });
    expect(db.ops).toHaveLength(0);
    expect(getDb).not.toHaveBeenCalled();
    expect(logged(logger.warn)).toContain("bad_signature");
    expect(logged(logger.warn)).not.toContain(CALLER);
    expect(logged(logger.warn)).not.toContain("Priya");
  });

  it("rejects a tampered body signed with the old body", async () => {
    const { db, getDb, handler } = setup({ phoneNumbers: [PHONE_ROW] });
    const original = JSON.stringify(transcriptionPayload());
    const tampered = JSON.stringify(transcriptionPayload({ conversationId: "conv_tampered" }));

    const res = await handler(
      requestFor(null, { body: tampered, signature: sign(original) }),
    );

    expect(res.status).toBe(401);
    expect((await readJson(res)).error).toBe("bad_signature");
    expect(db.ops).toHaveLength(0);
    expect(getDb).not.toHaveBeenCalled();
  });

  it("rejects a timestamp older than 30 minutes and accepts one 29 minutes old", async () => {
    const stale = setup({ phoneNumbers: [PHONE_ROW] });
    const staleRes = await stale.handler(
      requestFor(transcriptionPayload(), { t: nowSecs - 31 * 60 }),
    );
    expect(staleRes.status).toBe(401);
    expect((await readJson(staleRes)).error).toBe("stale_timestamp");
    expect(stale.db.ops).toHaveLength(0);

    const fresh = setup({ phoneNumbers: [PHONE_ROW] });
    const freshRes = await fresh.handler(
      requestFor(transcriptionPayload(), { t: nowSecs - 29 * 60 }),
    );
    expect(freshRes.status).toBe(200);
    expect(fresh.db.state.calls).toHaveLength(1);
  });

  it("rejects a missing signature header and a missing webhook secret", async () => {
    const noHeader = setup({ phoneNumbers: [PHONE_ROW] });
    const res1 = await noHeader.handler(requestFor(transcriptionPayload(), { signature: null }));
    expect(res1.status).toBe(401);
    expect((await readJson(res1)).error).toBe("missing_header");
    expect(noHeader.db.ops).toHaveLength(0);
    expect(noHeader.getDb).not.toHaveBeenCalled();

    const noSecret = setup({ phoneNumbers: [PHONE_ROW], webhookSecret: undefined });
    const res2 = await noSecret.handler(requestFor(transcriptionPayload()));
    expect(res2.status).toBe(401);
    expect((await readJson(res2)).error).toBe("missing_secret");
    expect(noSecret.db.ops).toHaveLength(0);
    expect(noSecret.getDb).not.toHaveBeenCalled();
  });

  it("returns 400 for a correctly signed body that is not JSON", async () => {
    const { db, getDb, handler } = setup({ phoneNumbers: [PHONE_ROW] });
    const raw = "this is not json";

    const res = await handler(requestFor(null, { body: raw, signature: sign(raw) }));

    expect(res.status).toBe(400);
    expect((await readJson(res)).error).toBe("invalid_json");
    expect(db.ops).toHaveLength(0);
    expect(getDb).not.toHaveBeenCalled();
  });

  it("returns 400 for signed JSON that is not a valid post-call payload", async () => {
    for (const payload of [
      {},
      { type: "post_call_transcription", data: { agent_id: AGENT_ID } },
      { type: "post_call_transcription" },
      { type: "call_initiation_failure", data: {} },
    ]) {
      const { db, getDb, handler } = setup({ phoneNumbers: [PHONE_ROW] });
      const res = await handler(requestFor(payload));
      expect(res.status, JSON.stringify(payload)).toBe(400);
      expect((await readJson(res)).error, JSON.stringify(payload)).toBe("invalid_payload");
      expect(db.ops).toHaveLength(0);
      expect(getDb).not.toHaveBeenCalled();
    }
  });

  it("acknowledges other event types without touching the database", async () => {
    const { getDb, handler } = setup({ phoneNumbers: [PHONE_ROW] });

    const res = await handler(requestFor({ type: "post_call_audio", data: {} }));

    expect(res.status).toBe(200);
    expect(await readJson(res)).toEqual({ ok: true, ignored: "post_call_audio" });
    expect(getDb).not.toHaveBeenCalled();
  });
});

// ---------------------------------------------------------------------------
// Failure modes
// ---------------------------------------------------------------------------

describe("ElevenLabs post-call webhook: failure modes", () => {
  it("returns 500 on a database error so ElevenLabs retries, and logs no secret or caller data", async () => {
    const failKeys = [
      "select:phone_numbers",
      "select:requests",
      "upsert:calls",
      "update:requests",
    ];
    for (const key of failKeys) {
      const { db, logger, handler } = setup({ phoneNumbers: [PHONE_ROW] });
      db.errors.set(key, { message: "simulated database failure" });

      const res = await handler(requestFor(transcriptionPayload()));

      expect(res.status, key).toBe(500);
      expect(await readJson(res), key).toEqual({ ok: false, error: "database_error" });
      const text = logged(logger.error);
      expect(text, key).toContain("simulated database failure");
      expect(text, key).not.toContain(SECRET);
      expect(text, key).not.toContain(CALLER);
      expect(text, key).not.toContain("Priya");
    }

    // The failure event has the same behaviour on a database error.
    const failure = setup({ phoneNumbers: [PHONE_ROW] });
    failure.db.errors.set("upsert:calls", { message: "simulated failure upsert error" });
    const res = await failure.handler(requestFor(failurePayload({ metadata: twilioMetadataFor() })));
    expect(res.status).toBe(500);
    expect(await readJson(res)).toEqual({ ok: false, error: "database_error" });
    expect(logged(failure.logger.error)).toContain("simulated failure upsert error");
  });

  it("returns 503 when Supabase is not configured", async () => {
    const { db, getDb, logger, handler } = setup({ phoneNumbers: [PHONE_ROW], withDb: false });

    const res = await handler(requestFor(transcriptionPayload()));

    expect(res.status).toBe(503);
    expect(await readJson(res)).toEqual({ ok: false, error: "not_configured" });
    expect(getDb).toHaveBeenCalledTimes(1);
    expect(db.ops).toHaveLength(0);
    expect(logged(logger.error)).toContain("Supabase is not configured");
  });
});

function twilioMetadataFor() {
  return { type: "twilio", body: { From: CALLER, To: BOLOLINE_NUMBER } };
}
