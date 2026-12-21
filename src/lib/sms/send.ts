// The one place that sends text messages (Twilio). Milestone 3 uses it for
// owner alerts only; Milestone 4 adds caller follow-ups and missed-call texts.
//
// sendSms() always runs these steps in this order:
//   1. normalize the number to E.164
//   2. refuse if sms_opt_outs has the number (row saved as blocked_optout)
//   3. refuse numbers outside SMS_TEST_ALLOWLIST while SMS_LIVE !== "true"
//      (row saved as blocked_allowlist)
//   4. insert the sms_messages row FIRST; the unique indexes make a second
//      owner_alert / caller_followup / missed_call / confirm / decline for the
//      same request or call fail (code 23505) and send nothing
//   5. call the Twilio Messages API from the business's BoloLine number
//   6. save provider_sid and status (sent / failed)
//
// Twilio is optional: with no TWILIO_ACCOUNT_SID / TWILIO_AUTH_TOKEN the row is
// saved as failed and the caller continues normally.

import type { SupabaseClient } from "@supabase/supabase-js";
import type { LanguageCode } from "../options";
import type { ServerLogger } from "../server-logger";
import { cleanToken, normalizeLanguageCode } from "../text";
import { toUsE164 } from "../waitlist-schema";

export type SmsPurpose =
  | "caller_followup"
  | "missed_call"
  | "owner_alert"
  | "confirm"
  | "decline"
  | "reply";

export type SmsEnv = Record<string, string | undefined>;

export type SmsDeps = {
  getDb: () => SupabaseClient | null;
  env?: SmsEnv;
  /** Inject a fake fetch in tests. */
  fetchImpl?: typeof fetch;
  logger?: ServerLogger;
};

export type SendSmsInput = {
  businessId: string;
  to: string;
  body: string;
  purpose: SmsPurpose;
  language?: LanguageCode | string | null;
  callId?: string | null;
  requestId?: string | null;
};

export type SendSmsResult =
  | { status: "sent"; sid: string | null }
  | { status: "already_sent" }
  | { status: "blocked_optout" }
  | { status: "blocked_allowlist" }
  | {
      status: "failed";
      reason:
        | "invalid_number"
        | "no_database"
        | "db_error"
        | "twilio_not_configured"
        | "twilio_error";
    };

/** US numbers become +1 E.164; international E.164 numbers pass through. */
export function normalizePhoneE164(raw: string): string | null {
  const trimmed = raw.trim();
  if (/^\+\d{8,15}$/.test(trimmed)) return trimmed;
  return toUsE164(trimmed);
}

/** SMS_TEST_ALLOWLIST: comma-separated phone numbers (team phones). */
export function parseAllowlist(raw: string | undefined): Set<string> {
  const out = new Set<string>();
  for (const part of (raw ?? "").split(",")) {
    const e164 = normalizePhoneE164(part);
    if (e164) out.add(e164);
  }
  return out;
}

type SmsRow = {
  business_id: string;
  call_id: string | null;
  request_id: string | null;
  to_number: string;
  direction: "outbound";
  purpose: SmsPurpose;
  language: string | null;
  body: string;
  status: "queued" | "blocked_optout" | "blocked_allowlist";
};

type InsertResult = { ok: true; id: string } | { ok: false; duplicate: boolean; message: string };

async function insertRow(db: SupabaseClient, row: SmsRow): Promise<InsertResult> {
  const { data, error } = await db.from("sms_messages").insert(row).select("id").single();
  if (error) {
    return { ok: false, duplicate: error.code === "23505", message: error.message };
  }
  const id = (data as { id?: unknown } | null)?.id;
  if (typeof id !== "string" || !id) {
    return { ok: false, duplicate: false, message: "insert returned no id" };
  }
  return { ok: true, id };
}

async function markRow(db: SupabaseClient, id: string, patch: Record<string, unknown>): Promise<void> {
  const { error } = await db.from("sms_messages").update(patch).eq("id", id);
  if (error) console.error("[sms] could not update sms_messages row:", error.message);
}

type TwilioResult = { ok: true; sid: string | null } | { ok: false; detail: string };

async function sendViaTwilio(
  fetchImpl: typeof fetch,
  sid: string,
  token: string,
  from: string,
  to: string,
  body: string,
): Promise<TwilioResult> {
  const url = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`;
  const auth = Buffer.from(`${sid}:${token}`, "utf8").toString("base64");
  const form = new URLSearchParams({ From: from, To: to, Body: body });
  try {
    const res = await fetchImpl(url, {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: form.toString(),
      signal: AbortSignal.timeout(8000),
    });
    let payload: Record<string, unknown> = {};
    try {
      payload = (await res.json()) as Record<string, unknown>;
    } catch {
      payload = {};
    }
    if (!res.ok) {
      const code = typeof payload.code === "number" ? payload.code : null;
      const message = typeof payload.message === "string" ? payload.message : "request failed";
      return { ok: false, detail: `HTTP ${res.status}${code ? ` (code ${code})` : ""}: ${message}` };
    }
    const providerSid = typeof payload.sid === "string" ? payload.sid : null;
    return { ok: true, sid: providerSid };
  } catch (err) {
    return { ok: false, detail: err instanceof Error ? err.message : String(err) };
  }
}

export async function sendSms(deps: SmsDeps, input: SendSmsInput): Promise<SendSmsResult> {
  const logger: ServerLogger = deps.logger ?? console;
  const env = deps.env ?? process.env;

  // 1. Number.
  const to = normalizePhoneE164(input.to);
  if (!to) {
    logger.warn("[sms] skipped: phone number is not valid E.164");
    return { status: "failed", reason: "invalid_number" };
  }

  const db = deps.getDb();
  if (!db) {
    logger.error("[sms] no database; text NOT sent");
    return { status: "failed", reason: "no_database" };
  }

  const baseRow = {
    business_id: input.businessId,
    call_id: input.callId ?? null,
    request_id: input.requestId ?? null,
    to_number: to,
    direction: "outbound" as const,
    purpose: input.purpose,
    language: normalizeLanguageCode(input.language) ?? null,
    body: input.body,
  };

  const recordBlocked = async (status: "blocked_optout" | "blocked_allowlist"): Promise<SendSmsResult | null> => {
    const inserted = await insertRow(db, { ...baseRow, status });
    if (!inserted.ok) {
      if (inserted.duplicate) return { status: "already_sent" };
      logger.error("[sms] could not record blocked text:", inserted.message);
      return { status: "failed", reason: "db_error" };
    }
    return null;
  };

  // 2. STOP list. Fail closed when the lookup itself fails.
  const optOut = await db.from("sms_opt_outs").select("phone_number").eq("phone_number", to).maybeSingle();
  if (optOut.error) {
    logger.error("[sms] opt-out lookup failed:", optOut.error.message);
    return { status: "failed", reason: "db_error" };
  }
  if (optOut.data) {
    const blocked = await recordBlocked("blocked_optout");
    return blocked ?? { status: "blocked_optout" };
  }

  // 3. Allowlist until texting registration is approved (SMS_LIVE=true).
  const live = (env.SMS_LIVE ?? "").trim().toLowerCase() === "true";
  const allowlist = parseAllowlist(env.SMS_TEST_ALLOWLIST);
  if (!live && !allowlist.has(to)) {
    const blocked = await recordBlocked("blocked_allowlist");
    return blocked ?? { status: "blocked_allowlist" };
  }

  // 4. Insert first; the unique indexes stop a duplicate text for one request or call.
  const inserted = await insertRow(db, { ...baseRow, status: "queued" });
  if (!inserted.ok) {
    if (inserted.duplicate) return { status: "already_sent" };
    logger.error("[sms] could not save sms_messages row:", inserted.message);
    return { status: "failed", reason: "db_error" };
  }
  const rowId = inserted.id;

  // 5. Twilio.
  const sid = cleanToken(env.TWILIO_ACCOUNT_SID);
  const token = cleanToken(env.TWILIO_AUTH_TOKEN);
  if (!sid || !token) {
    logger.warn(`[sms] Twilio is not configured; ${input.purpose} text not sent`);
    await markRow(db, rowId, { status: "failed" });
    return { status: "failed", reason: "twilio_not_configured" };
  }

  const phoneResult = await db
    .from("phone_numbers")
    .select("e164_number")
    .eq("business_id", input.businessId)
    .limit(1)
    .maybeSingle();
  if (phoneResult.error) {
    logger.error("[sms] phone number lookup failed:", phoneResult.error.message);
    await markRow(db, rowId, { status: "failed" });
    return { status: "failed", reason: "db_error" };
  }
  const from = (phoneResult.data as { e164_number?: unknown } | null)?.e164_number;
  if (typeof from !== "string" || !from) {
    logger.warn("[sms] business has no BoloLine number; text not sent");
    await markRow(db, rowId, { status: "failed" });
    return { status: "failed", reason: "twilio_not_configured" };
  }

  const fetchImpl = deps.fetchImpl ?? fetch;
  const sent = await sendViaTwilio(fetchImpl, sid, token, from, to, input.body);
  if (!sent.ok) {
    logger.error(`[sms] Twilio send failed: ${sent.detail}`);
    await markRow(db, rowId, { status: "failed" });
    return { status: "failed", reason: "twilio_error" };
  }

  // 6. Save the provider id and status.
  await markRow(db, rowId, { provider_sid: sent.sid, status: "sent" });
  return { status: "sent", sid: sent.sid };
}
