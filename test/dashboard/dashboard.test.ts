import { describe, expect, it } from "vitest";
import {
  formatCallDateLong,
  formatCaller,
  formatCallTime,
  formatDuration,
  outcomeLabel,
  outcomeTone,
} from "../../src/lib/dashboard/format";
import { groupOpenRequests, orderItems, requestSummary, type RequestLike } from "../../src/lib/dashboard/requests";
import { normalizeTranscript } from "../../src/lib/dashboard/transcript";

describe("dashboard formatting", () => {
  it("formats durations", () => {
    expect(formatDuration(73)).toBe("1m 13s");
    expect(formatDuration(42)).toBe("42s");
    expect(formatDuration(600)).toBe("10m 00s");
    expect(formatDuration(0)).toBe("0s");
    expect(formatDuration(null)).toBe("—");
    expect(formatDuration(undefined)).toBe("—");
  });

  it("formats caller numbers", () => {
    expect(formatCaller("+12815550100")).toBe("(281) 555-0100");
    expect(formatCaller("+12815550")).toBe("+12815550");
    expect(formatCaller(null)).toBe("Unknown caller");
    expect(formatCaller("")).toBe("Unknown caller");
  });

  it("shows call times in Chicago time", () => {
    // 2026-12-20 23:24 UTC is 5:24 PM in Chicago (CST, UTC-6).
    expect(formatCallTime("2026-12-20T23:24:11+00:00")).toBe("Dec 20, 5:24 PM");
    expect(formatCallDateLong("2026-12-20T23:24:11+00:00")).toBe("Sunday, December 20, 2026 at 5:24 PM");
    expect(formatCallTime(null)).toBe("Time not recorded");
    expect(formatCallTime("not a date")).toBe("Time not recorded");
  });

  it("maps outcomes to labels and badge tones", () => {
    expect(outcomeLabel("hung_up")).toBe("Hung up");
    expect(outcomeLabel("order")).toBe("Order");
    expect(outcomeTone("answered")).toBe("teal");
    expect(outcomeTone("order")).toBe("teal");
    expect(outcomeTone("message")).toBe("amber");
    expect(outcomeTone("failed")).toBe("red");
    expect(outcomeTone("hung_up")).toBe("neutral");
  });
});

describe("requests", () => {
  const base = {
    status: "new",
    language: "en",
    caller_name: "Tanay",
    callback_number: "+12815550100",
  };

  it("summarizes each kind from its details JSON", () => {
    expect(
      requestSummary("order", {
        items: [
          { name: "Butter Chicken", quantity: 1 },
          { name: "Garlic Naan", quantity: 2 },
        ],
        pickup_time: "5:00 PM",
        notes: null,
      }),
    ).toBe("Butter Chicken ×1, Garlic Naan ×2 · Pickup: 5:00 PM");
    expect(requestSummary("booking", { service: "Haircut", preferred_day: "Saturday", preferred_time: "10:00 AM" })).toBe(
      "Haircut · Saturday at 10:00 AM",
    );
    expect(requestSummary("message", { reason: "Ask about catering." })).toBe("Ask about catering.");
    expect(requestSummary("message", null)).toBe("Message for the owner");
  });

  it("reads order items safely", () => {
    expect(orderItems({ items: [{ name: "Naan", quantity: 2 }, { name: "" }, "bad", null] })).toEqual([
      { name: "Naan", quantity: 2 },
    ]);
    expect(orderItems({ items: "nope" })).toEqual([]);
  });

  it("groups open requests by kind with urgent first, then newest first", () => {
    const rows: RequestLike[] = [
      { ...base, id: "m1", kind: "message", urgent: false, created_at: "2026-12-20T10:00:00Z", details: { reason: "a" } },
      { ...base, id: "m2", kind: "message", urgent: true, created_at: "2026-12-20T09:00:00Z", details: { reason: "b" } },
      { ...base, id: "m3", kind: "message", urgent: false, created_at: "2026-12-20T11:00:00Z", details: { reason: "c" } },
      { ...base, id: "o1", kind: "order", urgent: false, created_at: "2026-12-20T08:00:00Z", details: {} },
      { ...base, id: "b1", kind: "booking", urgent: false, created_at: "2026-12-20T12:00:00Z", details: {} },
    ];
    const groups = groupOpenRequests(rows);
    expect(groups.map((g) => g.kind)).toEqual(["message", "booking", "order"]);
    expect(groups[0].items.map((r) => r.id)).toEqual(["m2", "m3", "m1"]);
  });
});

describe("normalizeTranscript", () => {
  it("turns the saved ElevenLabs transcript into display lines", () => {
    const lines = normalizeTranscript(
      [
        {
          role: "agent",
          message: "Thanks for calling Spice Garden!",
          time_in_call_secs: 0,
          conversation_turn_metrics: { language: "en" },
        },
        { role: "user", message: "Quiero una orden para llevar.", time_in_call_secs: 4 },
        { role: "agent", message: "null", tool_calls: [{ name: "request_order" }], time_in_call_secs: 20 },
        {
          role: "agent",
          message: "Listo, su orden fue guardada.",
          time_in_call_secs: 24,
          conversation_turn_metrics: { language: "es" },
        },
      ],
      "es",
    );
    expect(lines).toEqual([
      { who: "agent", text: "Thanks for calling Spice Garden!", language: "en", timeSeconds: 0 },
      { who: "caller", text: "Quiero una orden para llevar.", language: "es", timeSeconds: 4 },
      { who: "agent", text: "Listo, su orden fue guardada.", language: "es", timeSeconds: 24 },
    ]);
  });

  it("returns an empty list for missing or odd data", () => {
    expect(normalizeTranscript(null)).toEqual([]);
    expect(normalizeTranscript("text")).toEqual([]);
    expect(normalizeTranscript([null, 5, { role: "agent", message: "   " }])).toEqual([]);
  });

  it("falls back to the call language for caller lines and unknown agent languages", () => {
    const lines = normalizeTranscript([{ role: "user", message: "Hola" }], "es-MX");
    expect(lines[0].language).toBe("es");
    expect(normalizeTranscript([{ role: "agent", message: "Hi", conversation_turn_metrics: { language: "fr" } }], "en")[0].language).toBe("en");
  });
});
