import { describe, expect, it, vi } from "vitest";
import { sendSms, parseAllowlist, normalizePhoneE164, type SmsDeps } from "../../src/lib/sms/send";
import { notifyOwnerAlert } from "../../src/lib/sms/owner-alert";
import { ownerAlertBody } from "../../src/lib/sms/templates";
import { createFakeSmsDb, type Row } from "../helpers/fake-sms-db";

const BIZ = "11111111-1111-4111-8111-111111111111";
const REQ = "22222222-2222-4222-8222-222222222222";
const TEAM_PHONE = "+12815550100";
const OWNER_PHONE = "+12815550142";
const BOLOLINE = "+12815550199";
const ENV = {
  SMS_TEST_ALLOWLIST: TEAM_PHONE,
  TWILIO_ACCOUNT_SID: "AC_test_sid",
  TWILIO_AUTH_TOKEN: "super-secret-token",
};

function createLogger() {
  return { info: vi.fn(), warn: vi.fn(), error: vi.fn() };
}

function logged(spy: { mock: { calls: unknown[][] } }): string {
  return spy.mock.calls.flat().map((part) => String(part)).join("\n");
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function setup(
  options: {
    state?: Record<string, Row[]>;
    env?: Record<string, string | undefined>;
    twilioResponse?: () => Response;
    withDb?: boolean;
  } = {},
) {
  const db = createFakeSmsDb({
    businesses: [{ id: BIZ, name: "Spice Garden" }],
    phone_numbers: [{ id: "pn_1", business_id: BIZ, e164_number: BOLOLINE }],
    ...(options.state ?? {}),
  });
  const fetchImpl = vi.fn(async () =>
    options.twilioResponse ? options.twilioResponse() : jsonResponse({ sid: "SM_fake_1" }),
  );
  const logger = createLogger();
  const deps: SmsDeps = {
    getDb: () => (options.withDb === false ? null : db.client),
    env: options.env ?? ENV,
    fetchImpl: fetchImpl as unknown as typeof fetch,
    logger,
  };
  return { db, fetchImpl, logger, deps };
}

describe("SMS helpers", () => {
  it("normalizes US numbers and keeps E.164 numbers", () => {
    expect(normalizePhoneE164("(281) 555-0100")).toBe("+12815550100");
    expect(normalizePhoneE164("+447700900123")).toBe("+447700900123");
    expect(normalizePhoneE164("hello")).toBeNull();
  });

  it("parses the allowlist and ignores blank or invalid entries", () => {
    const set = parseAllowlist(" (281) 555-0100 , , nope , +12815550142 ");
    expect([...set].sort()).toEqual(["+12815550100", "+12815550142"]);
    expect(parseAllowlist(undefined).size).toBe(0);
  });

  it("builds a short English owner alert", () => {
    const body = ownerAlertBody({
      businessName: "Spice Garden",
      kind: "order",
      callerName: "Tanay",
      callbackNumber: OWNER_PHONE,
      details: {
        items: [
          { name: "Butter Chicken", quantity: 1 },
          { name: "Garlic Naan", quantity: 2 },
        ],
        pickup_time: "5:00 PM",
      },
    });
    expect(body).toBe(
      "Spice Garden: new order request from Tanay (+12815550142). Butter Chicken x1, Garlic Naan x2. Pickup 5:00 PM.",
    );
    expect(body.length).toBeLessThanOrEqual(160);
  });

  it("marks urgent messages and clips long ones to 160 characters", () => {
    const body = ownerAlertBody({
      businessName: "Spice Garden",
      kind: "message",
      callerName: "Priya",
      urgent: true,
      details: { reason: "Please call me back about a catering order for forty people. ".repeat(4) },
    });
    expect(body.startsWith("URGENT Spice Garden: new message from Priya.")).toBe(true);
    expect(body.length).toBeLessThanOrEqual(160);
    expect(body.endsWith("...")).toBe(true);
  });

  it("summarizes booking requests", () => {
    const body = ownerAlertBody({
      businessName: "Example Salon",
      kind: "booking",
      callerName: "Ana",
      details: { service: "Haircut", preferred_day: "Saturday", preferred_time: "10:00 AM" },
    });
    expect(body).toContain("new booking request from Ana.");
    expect(body).toContain("Haircut - Saturday 10:00 AM.");
  });
});

describe("sendSms gates", () => {
  it("blocks a number outside SMS_TEST_ALLOWLIST while SMS_LIVE is not true", async () => {
    const { db, fetchImpl, deps } = setup();
    const result = await sendSms(deps, {
      businessId: BIZ,
      to: "+12815550142",
      body: "Hello",
      purpose: "caller_followup",
    });
    expect(result).toEqual({ status: "blocked_allowlist" });
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(db.state.sms_messages).toHaveLength(1);
    expect(db.state.sms_messages[0].status).toBe("blocked_allowlist");
    expect(db.state.sms_messages[0].to_number).toBe("+12815550142");
  });

  it("allows a number outside the allowlist only when SMS_LIVE=true", async () => {
    const { db, fetchImpl, deps } = setup({ env: { ...ENV, SMS_LIVE: "true" } });
    const result = await sendSms(deps, {
      businessId: BIZ,
      to: OWNER_PHONE,
      body: "Hello",
      purpose: "owner_alert",
      requestId: REQ,
    });
    expect(result).toEqual({ status: "sent", sid: "SM_fake_1" });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(db.state.sms_messages[0].status).toBe("sent");
  });

  it("refuses an opted-out number even when it is allowlisted", async () => {
    const { db, fetchImpl, deps } = setup({
      state: { sms_opt_outs: [{ phone_number: TEAM_PHONE }] },
    });
    const result = await sendSms(deps, {
      businessId: BIZ,
      to: TEAM_PHONE,
      body: "Hello",
      purpose: "missed_call",
    });
    expect(result).toEqual({ status: "blocked_optout" });
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(db.state.sms_messages[0].status).toBe("blocked_optout");
  });

  it("never sends a second owner alert for the same request", async () => {
    const { db, fetchImpl, deps } = setup({
      state: {
        sms_messages: [
          {
            id: "old",
            business_id: BIZ,
            request_id: REQ,
            purpose: "owner_alert",
            to_number: TEAM_PHONE,
            status: "sent",
          },
        ],
      },
    });
    const result = await sendSms(deps, {
      businessId: BIZ,
      to: TEAM_PHONE,
      body: "Hello again",
      purpose: "owner_alert",
      requestId: REQ,
    });
    expect(result).toEqual({ status: "already_sent" });
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(db.state.sms_messages).toHaveLength(1);
  });

  it("sends through Twilio from the business number and saves provider_sid", async () => {
    const { db, fetchImpl, deps } = setup();
    const result = await sendSms(deps, {
      businessId: BIZ,
      to: TEAM_PHONE,
      body: "Hello",
      purpose: "owner_alert",
      requestId: REQ,
    });
    expect(result).toEqual({ status: "sent", sid: "SM_fake_1" });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.twilio.com/2010-04-01/Accounts/AC_test_sid/Messages.json");
    expect(init.method).toBe("POST");
    const headers = init.headers as Record<string, string>;
    expect(headers.Authorization).toBe(`Basic ${Buffer.from("AC_test_sid:super-secret-token").toString("base64")}`);
    const form = new URLSearchParams(String(init.body));
    expect(form.get("From")).toBe(BOLOLINE);
    expect(form.get("To")).toBe(TEAM_PHONE);
    expect(form.get("Body")).toBe("Hello");
    const row = db.state.sms_messages[0];
    expect(row.status).toBe("sent");
    expect(row.provider_sid).toBe("SM_fake_1");
    expect(row.request_id).toBe(REQ);
  });

  it("saves a failed row when Twilio is not configured", async () => {
    const { db, fetchImpl, deps } = setup({
      env: { SMS_TEST_ALLOWLIST: TEAM_PHONE },
    });
    const result = await sendSms(deps, {
      businessId: BIZ,
      to: TEAM_PHONE,
      body: "Hello",
      purpose: "owner_alert",
      requestId: REQ,
    });
    expect(result).toEqual({ status: "failed", reason: "twilio_not_configured" });
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(db.state.sms_messages[0].status).toBe("failed");
  });

  it("saves a failed row when Twilio returns an error, and logs no token", async () => {
    const { db, logger, deps } = setup({
      twilioResponse: () => jsonResponse({ code: 21211, message: "Invalid 'To' Phone Number" }, 400),
    });
    const result = await sendSms(deps, {
      businessId: BIZ,
      to: TEAM_PHONE,
      body: "Hello",
      purpose: "owner_alert",
      requestId: REQ,
    });
    expect(result).toEqual({ status: "failed", reason: "twilio_error" });
    expect(db.state.sms_messages[0].status).toBe("failed");
    const all = logged(logger.error) + logged(logger.warn) + logged(logger.info);
    expect(all).toContain("HTTP 400");
    expect(all).not.toContain("super-secret-token");
  });

  it("rejects an invalid number before touching the database", async () => {
    const { db, deps } = setup();
    const result = await sendSms(deps, {
      businessId: BIZ,
      to: "not-a-number",
      body: "Hello",
      purpose: "owner_alert",
    });
    expect(result).toEqual({ status: "failed", reason: "invalid_number" });
    expect(db.ops).toHaveLength(0);
  });
});

describe("owner alerts", () => {
  it("texts the business owner's phone, with the request summary", async () => {
    const { db, fetchImpl, deps } = setup({
      state: { users: [{ id: "u1", business_id: BIZ, role: "owner", phone: TEAM_PHONE }] },
    });
    const result = await notifyOwnerAlert(deps, {
      businessId: BIZ,
      requestId: REQ,
      kind: "message",
      callerName: "Priya",
      callbackNumber: OWNER_PHONE,
      urgent: true,
      details: { reason: "Ask about catering." },
    });
    expect(result).toEqual({ status: "sent", sid: "SM_fake_1" });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const form = new URLSearchParams(String((fetchImpl.mock.calls[0] as unknown as [string, RequestInit])[1].body));
    expect(form.get("To")).toBe(TEAM_PHONE);
    expect(form.get("Body")).toContain("URGENT Spice Garden: new message from Priya");
    expect(form.get("Body")).toContain("Ask about catering.");
    expect(db.state.sms_messages[0].purpose).toBe("owner_alert");
    expect(db.state.sms_messages[0].language).toBe("en");
  });

  it("blocks an owner phone that is not allowlisted yet", async () => {
    const { db, fetchImpl, deps } = setup({
      state: { users: [{ id: "u1", business_id: BIZ, role: "owner", phone: OWNER_PHONE }] },
    });
    const result = await notifyOwnerAlert(deps, {
      businessId: BIZ,
      requestId: REQ,
      kind: "order",
      details: { items: [{ name: "Garlic Naan", quantity: 1 }] },
    });
    expect(result).toEqual({ status: "blocked_allowlist" });
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(db.state.sms_messages[0].status).toBe("blocked_allowlist");
    expect(db.state.sms_messages[0].to_number).toBe(OWNER_PHONE);
  });

  it("falls back to the forwarding number when the owner has no phone on file", async () => {
    const { fetchImpl, deps } = setup({
      state: {
        phone_numbers: [{ id: "pn_1", business_id: BIZ, e164_number: BOLOLINE, owner_forwarding_number: TEAM_PHONE }],
      },
    });
    const result = await notifyOwnerAlert(deps, {
      businessId: BIZ,
      requestId: REQ,
      kind: "booking",
      details: { service: "Haircut", preferred_day: "Friday", preferred_time: "2:00 PM" },
    });
    expect(result).toEqual({ status: "sent", sid: "SM_fake_1" });
    const form = new URLSearchParams(String((fetchImpl.mock.calls[0] as unknown as [string, RequestInit])[1].body));
    expect(form.get("To")).toBe(TEAM_PHONE);
  });

  it("skips when the business has no owner phone anywhere", async () => {
    const { db, fetchImpl, deps } = setup();
    const result = await notifyOwnerAlert(deps, {
      businessId: BIZ,
      requestId: REQ,
      kind: "message",
      details: { reason: "Hi" },
    });
    expect(result).toEqual({ status: "skipped", reason: "no_recipient" });
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(db.state.sms_messages).toHaveLength(0);
  });
});
