import { describe, expect, it, vi } from "vitest";
import { createToolRequestHandler } from "../../src/lib/tools/handle";
import { createFakeDb } from "../helpers/fake-supabase";

const SECRET = "tool-secret-abc";
const BIZ_ID = "11111111-1111-4111-8111-111111111111";

function createLogger() {
  return { warn: vi.fn(), error: vi.fn() };
}

function orderRequest() {
  return new Request("https://bololine.vercel.app/api/tools/request_order", {
    method: "POST",
    headers: { "content-type": "application/json", "x-bololine-tool-secret": SECRET },
    body: JSON.stringify({
      business_id: BIZ_ID,
      conversation_id: "conv_123",
      caller_id: "+12815550142",
      caller_name: "Priya",
      callback_number: "",
      language: "en",
      pickup_time: "7:30 PM",
      items: [{ name: "Butter Chicken", quantity: 2 }],
      notes: "",
    }),
  });
}

describe("server tools: owner alert", () => {
  it("alerts the owner after saving a request, with the new request id", async () => {
    const db = createFakeDb({ businesses: [BIZ_ID] });
    const notifyOwner = vi.fn(async () => undefined);
    const handler = createToolRequestHandler({
      getDb: () => db.client,
      toolSecret: SECRET,
      logger: createLogger(),
      notifyOwner,
    });

    const res = await handler(orderRequest(), "request_order");

    expect(res.status).toBe(200);
    expect((await res.json()).ok).toBe(true);
    const saved = db.state.requests[0];
    expect(notifyOwner).toHaveBeenCalledTimes(1);
    expect(notifyOwner).toHaveBeenCalledWith({
      businessId: BIZ_ID,
      requestId: saved.id,
      kind: "order",
      callerName: "Priya",
      callbackNumber: "+12815550142",
      urgent: false,
      details: {
        pickup_time: "7:30 PM",
        items: [{ name: "Butter Chicken", quantity: 2 }],
        notes: null,
      },
    });
  });

  it("still confirms the request when the alert fails", async () => {
    const db = createFakeDb({ businesses: [BIZ_ID] });
    const logger = createLogger();
    const notifyOwner = vi.fn(async () => {
      throw new Error("sms down");
    });
    const handler = createToolRequestHandler({
      getDb: () => db.client,
      toolSecret: SECRET,
      logger,
      notifyOwner,
    });

    const res = await handler(orderRequest(), "request_order");

    expect(res.status).toBe(200);
    expect((await res.json()).ok).toBe(true);
    expect(db.state.requests).toHaveLength(1);
    expect(String(logger.error.mock.calls.flat().join(" "))).toContain("owner alert failed");
  });

  it("does not alert when the request was not saved", async () => {
    const db = createFakeDb({ businesses: [BIZ_ID] });
    db.errors.set("insert:requests", { message: "db down" });
    const notifyOwner = vi.fn(async () => undefined);
    const handler = createToolRequestHandler({
      getDb: () => db.client,
      toolSecret: SECRET,
      logger: createLogger(),
      notifyOwner,
    });

    const res = await handler(orderRequest(), "request_order");

    expect(res.status).toBe(500);
    expect(notifyOwner).not.toHaveBeenCalled();
  });
});
