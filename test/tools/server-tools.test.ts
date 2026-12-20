import { describe, expect, it, vi } from "vitest";
import { createToolRequestHandler } from "../../src/lib/tools/handle";
import { createFakeDb, type FakeError } from "../helpers/fake-supabase";

// ---------------------------------------------------------------------------
// Constants and fixtures
// ---------------------------------------------------------------------------

const SECRET = "tool-secret-abc";
const BIZ_ID = "11111111-1111-4111-8111-111111111111";
const UNKNOWN_BIZ = "99999999-9999-4999-8999-999999999999";

function createLogger() {
  return { warn: vi.fn(), error: vi.fn() };
}

function logged(spy: { mock: { calls: unknown[][] } }): string {
  return spy.mock.calls
    .flat()
    .map((part) => String(part))
    .join("\n");
}

function setup(
  options: {
    businesses?: string[];
    fail?: FakeError;
    toolSecret?: string | undefined;
    withDb?: boolean;
  } = {},
) {
  const db = createFakeDb({ businesses: options.businesses, fail: options.fail });
  const logger = createLogger();
  const getDb = vi.fn(() => (options.withDb === false ? null : db.client));
  const handler = createToolRequestHandler({
    getDb,
    toolSecret: "toolSecret" in options ? options.toolSecret : SECRET,
    logger,
  });
  return { db, logger, getDb, handler };
}

function toolRequest(
  body: unknown,
  options: { secret?: string | null; tool?: string; raw?: boolean } = {},
): Request {
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (options.secret !== null) {
    headers["x-bololine-tool-secret"] = options.secret ?? SECRET;
  }
  const raw = options.raw ? String(body) : JSON.stringify(body);
  return new Request(`https://bololine.vercel.app/api/tools/${options.tool ?? "take_message"}`, {
    method: "POST",
    headers,
    body: raw,
  });
}

const COMMON = {
  business_id: BIZ_ID,
  conversation_id: "conv_123",
  caller_id: "+12815550142",
  caller_name: "Priya",
  callback_number: "",
  language: "es-MX",
};

const MESSAGE_BODY = {
  ...COMMON,
  reason: "Table for four tonight at 7.",
  urgent: false,
};

const BOOKING_BODY = {
  ...COMMON,
  service: "Haircut",
  preferred_day: "Saturday",
  preferred_time: "10:00 AM",
  notes: "First visit.",
};

const ORDER_BODY = {
  ...COMMON,
  pickup_time: "7:30 PM",
  items: [
    { name: "Butter Chicken", quantity: 2 },
    { name: "Garlic Naan", quantity: 1 },
  ],
  notes: "",
};

// ---------------------------------------------------------------------------
// Authentication
// ---------------------------------------------------------------------------

describe("server tools: authentication", () => {
  it("rejects a missing secret header with 401 and does not touch the database", async () => {
    const { db, getDb, logger, handler } = setup();

    const res = await handler(toolRequest(MESSAGE_BODY, { secret: null }), "take_message");

    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ ok: false, error: "unauthorized" });
    expect(db.ops).toHaveLength(0);
    expect(getDb).not.toHaveBeenCalled();
    const text = logged(logger.warn);
    expect(text).toContain("missing or wrong secret");
    expect(text).not.toContain(SECRET);
  });

  it("rejects a wrong secret header with 401", async () => {
    const { db, getDb, logger, handler } = setup();

    const res = await handler(
      toolRequest(MESSAGE_BODY, { secret: "tool-secret-wrong" }),
      "take_message",
    );

    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ ok: false, error: "unauthorized" });
    expect(db.ops).toHaveLength(0);
    expect(getDb).not.toHaveBeenCalled();
    expect(logged(logger.warn)).not.toContain("tool-secret-wrong");
    expect(logged(logger.warn)).not.toContain(SECRET);
  });

  it("returns 503 when TOOL_WEBHOOK_SECRET is empty or not set", async () => {
    for (const toolSecret of [undefined, "", "   ", "<>"] as (string | undefined)[]) {
      const { db, getDb, logger, handler } = setup({ toolSecret });

      const res = await handler(toolRequest(MESSAGE_BODY), "take_message");

      expect(res.status, String(toolSecret)).toBe(503);
      expect(await res.json(), String(toolSecret)).toEqual({
        ok: false,
        error: "not_configured",
      });
      expect(db.ops).toHaveLength(0);
      expect(getDb).not.toHaveBeenCalled();
      expect(logged(logger.error)).toContain("TOOL_WEBHOOK_SECRET is not configured");
    }
  });

  it("accepts a secret pasted with angle brackets, quotes and spaces", async () => {
    const { db, logger, handler } = setup({ toolSecret: ` <"${SECRET}"> ` });

    const res = await handler(toolRequest(MESSAGE_BODY), "take_message");

    expect(res.status).toBe(200);
    expect(db.state.requests).toHaveLength(1);
    expect(logged(logger.warn)).not.toContain(SECRET);
  });

  it("checking the secret happens before the tool name and body", async () => {
    const { db, handler } = setup();

    const res = await handler(toolRequest("not json", { raw: true, secret: "wrong" }), "unknown_tool");

    expect(res.status).toBe(401);
    expect(db.ops).toHaveLength(0);
  });
});

// ---------------------------------------------------------------------------
// Tool name and request validation
// ---------------------------------------------------------------------------

describe("server tools: tool name and validation", () => {
  it("returns 404 for an unknown tool and does not touch the database", async () => {
    for (const tool of ["delete_everything", "Take_Message", "take-message", ""]) {
      const { db, getDb, handler } = setup();

      const res = await handler(toolRequest(MESSAGE_BODY), tool);

      expect(res.status, tool).toBe(404);
      expect(await res.json(), tool).toEqual({ ok: false, error: "unknown_tool" });
      expect(db.ops).toHaveLength(0);
      expect(getDb).not.toHaveBeenCalled();
    }
  });

  it("returns 400 and inserts nothing for invalid fields or bodies", async () => {
    const cases: { name: string; tool: string; body: unknown; raw?: boolean }[] = [
      {
        name: "take_message without reason",
        tool: "take_message",
        body: { ...COMMON, urgent: false },
      },
      {
        name: "take_message with blank reason",
        tool: "take_message",
        body: { ...MESSAGE_BODY, reason: "   " },
      },
      {
        name: "take_message with a string urgent flag",
        tool: "take_message",
        body: { ...MESSAGE_BODY, urgent: "yes" },
      },
      {
        name: "booking without service",
        tool: "request_booking",
        body: { ...COMMON, preferred_day: "Saturday", preferred_time: "10:00 AM" },
      },
      {
        name: "booking without preferred_day",
        tool: "request_booking",
        body: { ...COMMON, service: "Haircut", preferred_time: "10:00 AM" },
      },
      {
        name: "booking without preferred_time",
        tool: "request_booking",
        body: { ...COMMON, service: "Haircut", preferred_day: "Saturday" },
      },
      {
        name: "order with no items",
        tool: "request_order",
        body: { ...COMMON, pickup_time: "7:30 PM", items: [] },
      },
      {
        name: "order with quantity 0",
        tool: "request_order",
        body: { ...COMMON, pickup_time: "7:30 PM", items: [{ name: "Garlic Naan", quantity: 0 }] },
      },
      {
        name: "order with a fractional quantity",
        tool: "request_order",
        body: { ...COMMON, pickup_time: "7:30 PM", items: [{ name: "Garlic Naan", quantity: 1.5 }] },
      },
      {
        name: "order with a blank item name",
        tool: "request_order",
        body: { ...COMMON, pickup_time: "7:30 PM", items: [{ name: "  ", quantity: 1 }] },
      },
      {
        name: "order without pickup_time",
        tool: "request_order",
        body: { ...COMMON, items: [{ name: "Garlic Naan", quantity: 1 }] },
      },
      {
        name: "non-UUID business_id",
        tool: "take_message",
        body: { ...MESSAGE_BODY, business_id: "not-a-uuid" },
      },
      {
        name: "missing business_id",
        tool: "take_message",
        body: { ...MESSAGE_BODY, business_id: undefined },
      },
      {
        name: "blank conversation_id",
        tool: "take_message",
        body: { ...MESSAGE_BODY, conversation_id: "  " },
      },
      {
        name: "array body",
        tool: "take_message",
        body: [MESSAGE_BODY],
      },
      {
        name: "body is not JSON",
        tool: "take_message",
        body: "not json at all",
        raw: true,
      },
      {
        name: "body is JSON null",
        tool: "take_message",
        body: "null",
        raw: true,
      },
    ];

    for (const testCase of cases) {
      const { db, getDb, logger, handler } = setup();

      const res = await handler(
        toolRequest(testCase.body, { raw: testCase.raw, tool: testCase.tool }),
        testCase.tool,
      );

      expect(res.status, testCase.name).toBe(400);
      const body = (await res.json()) as Record<string, unknown>;
      expect(body.ok, testCase.name).toBe(false);
      expect(body.error, testCase.name).toBe("invalid_request");
      expect(String(body.message), testCase.name).toContain("Ask the caller");
      expect(db.ops, testCase.name).toHaveLength(0);
      expect(getDb, testCase.name).not.toHaveBeenCalled();
      expect(logged(logger.warn), testCase.name).not.toContain(SECRET);
    }
  });
});

// ---------------------------------------------------------------------------
// Successful tool calls
// ---------------------------------------------------------------------------

describe("server tools: saved requests", () => {
  const ROW_KEYS = [
    "business_id",
    "call_id",
    "callback_number",
    "caller_name",
    "details",
    "id",
    "kind",
    "language",
    "provider_conversation_id",
    "status",
    "urgent",
  ];

  it("saves take_message with the exact fields and returns the spoken confirmation", async () => {
    const { db, logger, handler } = setup();

    const res = await handler(toolRequest(MESSAGE_BODY), "take_message");

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      ok: true,
      message: "The message was saved for the owner. Tell the caller the owner will get the message.",
    });
    expect(db.state.requests).toHaveLength(1);
    const row = db.state.requests[0];
    expect(row).toMatchObject({
      business_id: BIZ_ID,
      call_id: null,
      provider_conversation_id: "conv_123",
      kind: "message",
      caller_name: "Priya",
      callback_number: "+12815550142",
      language: "es",
      details: { reason: "Table for four tonight at 7." },
      urgent: false,
      status: "new",
    });
    expect(Object.keys(row).sort()).toEqual(ROW_KEYS);
    expect(db.ops).toEqual(["insert requests"]);
    expect(logger.warn).not.toHaveBeenCalled();
    expect(logger.error).not.toHaveBeenCalled();
  });

  it("marks an urgent take_message as urgent with the urgent confirmation", async () => {
    const { db, handler } = setup();
    const body = { ...MESSAGE_BODY, reason: "Caller wants to speak to the owner now.", urgent: true };

    const res = await handler(toolRequest(body), "take_message");

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      ok: true,
      message:
        "The urgent message was saved for the owner. Tell the caller the owner will get the message as soon as possible.",
    });
    expect(db.state.requests[0]).toMatchObject({
      kind: "message",
      urgent: true,
      details: { reason: "Caller wants to speak to the owner now." },
    });
  });

  it("uses the caller's stated number first and normalizes US numbers to E.164", async () => {
    const stated = setup();
    const res1 = await stated.handler(
      toolRequest({ ...MESSAGE_BODY, callback_number: "281-555-0123", caller_id: "+12815550142" }),
      "take_message",
    );
    expect(res1.status).toBe(200);
    expect(stated.db.state.requests[0].callback_number).toBe("+12815550123");

    const elevenDigit = setup();
    const res2 = await elevenDigit.handler(
      toolRequest({ ...MESSAGE_BODY, callback_number: "1 (832) 555-0199", caller_id: null }),
      "take_message",
    );
    expect(res2.status).toBe(200);
    expect(elevenDigit.db.state.requests[0].callback_number).toBe("+18325550199");

    const international = setup();
    const res3 = await international.handler(
      toolRequest({ ...MESSAGE_BODY, callback_number: "+44 20 7946 0958", caller_id: null }),
      "take_message",
    );
    expect(res3.status).toBe(200);
    expect(international.db.state.requests[0].callback_number).toBe("+44 20 7946 0958");
  });

  it("treats blank optional fields as null and normalizes language codes", async () => {
    const blank = setup();
    const res = await blank.handler(
      toolRequest({
        business_id: BIZ_ID,
        conversation_id: "conv_blank",
        caller_name: "   ",
        callback_number: "",
        caller_id: null,
        language: null,
        reason: "Please call me back.",
        urgent: false,
      }),
      "take_message",
    );
    expect(res.status).toBe(200);
    expect(blank.db.state.requests[0]).toMatchObject({
      caller_name: null,
      callback_number: null,
      language: null,
    });

    const languageCases: [string, string | null][] = [
      ["zh_CN", "zh"],
      ["ur-PK", "ur"],
      ["HI", "hi"],
      ["fr", null],
      ["Spanish", null],
    ];
    for (const [input, expected] of languageCases) {
      const { db, handler } = setup();
      const res2 = await handler(
        toolRequest({ ...MESSAGE_BODY, language: input }),
        "take_message",
      );
      expect(res2.status, input).toBe(200);
      expect(db.state.requests[0].language, input).toBe(expected);
    }
  });

  it("saves request_booking with kind booking, urgent false and a booking confirmation", async () => {
    const { db, handler } = setup();

    const res = await handler(toolRequest(BOOKING_BODY), "request_booking");

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      ok: true,
      message:
        "The booking request was saved. Tell the caller the business will confirm by text shortly. Do not say it is booked or confirmed.",
    });
    expect(db.state.requests).toHaveLength(1);
    expect(db.state.requests[0]).toMatchObject({
      business_id: BIZ_ID,
      call_id: null,
      provider_conversation_id: "conv_123",
      kind: "booking",
      caller_name: "Priya",
      callback_number: "+12815550142",
      language: "es",
      details: {
        service: "Haircut",
        preferred_day: "Saturday",
        preferred_time: "10:00 AM",
        notes: "First visit.",
      },
      urgent: false,
      status: "new",
    });

    // Notes are optional.
    const noNotes = setup();
    const res2 = await noNotes.handler(
      toolRequest({
        ...COMMON,
        service: "Gel manicure",
        preferred_day: "Friday",
        preferred_time: "afternoon",
      }),
      "request_booking",
    );
    expect(res2.status).toBe(200);
    expect(noNotes.db.state.requests[0].details).toEqual({
      service: "Gel manicure",
      preferred_day: "Friday",
      preferred_time: "afternoon",
      notes: null,
    });
  });

  it("saves request_order with kind order, urgent false, items and an order confirmation", async () => {
    const { db, handler } = setup();

    const res = await handler(toolRequest(ORDER_BODY), "request_order");

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      ok: true,
      message:
        "The order request was saved. Tell the caller the business will confirm by text shortly. Do not take payment.",
    });
    expect(db.state.requests).toHaveLength(1);
    expect(db.state.requests[0]).toMatchObject({
      business_id: BIZ_ID,
      call_id: null,
      provider_conversation_id: "conv_123",
      kind: "order",
      caller_name: "Priya",
      callback_number: "+12815550142",
      language: "es",
      details: {
        pickup_time: "7:30 PM",
        items: [
          { name: "Butter Chicken", quantity: 2 },
          { name: "Garlic Naan", quantity: 1 },
        ],
        notes: null,
      },
      urgent: false,
      status: "new",
    });
  });

  it("drops unknown extra properties from the payload", async () => {
    const { db, handler } = setup();

    const res = await handler(
      toolRequest({ ...MESSAGE_BODY, extra_field: "ignore me", money: 100 }),
      "take_message",
    );

    expect(res.status).toBe(200);
    expect(db.state.requests[0]).not.toHaveProperty("extra_field");
    expect(db.state.requests[0]).not.toHaveProperty("money");
    expect(Object.keys(db.state.requests[0]).sort()).toEqual(ROW_KEYS);
  });

  it("never includes the secret in responses or logs", async () => {
    const { logger, handler } = setup();
    const res = await handler(toolRequest(MESSAGE_BODY), "take_message");
    expect(res.status).toBe(200);
    const text = JSON.stringify(await res.json()) + logged(logger.warn) + logged(logger.error);
    expect(text).not.toContain(SECRET);
  });
});

// ---------------------------------------------------------------------------
// Database failure modes
// ---------------------------------------------------------------------------

describe("server tools: database failure modes", () => {
  it("returns 422 for an unknown business (foreign key violation 23503)", async () => {
    const { db, logger, handler } = setup({ businesses: [BIZ_ID] });

    const res = await handler(
      toolRequest({ ...MESSAGE_BODY, business_id: UNKNOWN_BIZ }),
      "take_message",
    );

    expect(res.status).toBe(422);
    const body = (await res.json()) as Record<string, unknown>;
    expect(body).toMatchObject({ ok: false, error: "unknown_business" });
    expect(String(body.message)).toContain("could not be saved for this business");
    expect(db.ops).toEqual(["insert requests"]);
    expect(db.state.requests).toHaveLength(0);
    expect(logged(logger.warn)).toContain(UNKNOWN_BIZ);
    expect(logged(logger.warn)).not.toContain(SECRET);
  });

  it("returns 500 with a generic line the agent can say on any other database error", async () => {
    const { db, logger, handler } = setup({ fail: { message: "simulated insert failure" } });

    const res = await handler(toolRequest(MESSAGE_BODY), "take_message");

    expect(res.status).toBe(500);
    const body = (await res.json()) as Record<string, unknown>;
    expect(body).toMatchObject({ ok: false, error: "database_error" });
    expect(String(body.message)).toContain("Apologize");
    expect(String(body.message)).not.toContain("simulated");
    expect(db.state.requests).toHaveLength(0);
    const text = logged(logger.error);
    expect(text).toContain("simulated insert failure");
    expect(text).not.toContain(SECRET);
  });

  it("returns 503 when Supabase is not configured, and inserts nothing", async () => {
    const { db, getDb, logger, handler } = setup({ withDb: false });

    const res = await handler(toolRequest(MESSAGE_BODY), "take_message");

    expect(res.status).toBe(503);
    const body = (await res.json()) as Record<string, unknown>;
    expect(body).toMatchObject({ ok: false, error: "not_configured" });
    expect(String(body.message)).toContain("Apologize");
    expect(getDb).toHaveBeenCalledTimes(1);
    expect(db.ops).toHaveLength(0);
    expect(logged(logger.error)).toContain("Supabase is not configured");
  });
});
