// Server tools called by the voice agent during a call:
//   POST /api/tools/take_message
//   POST /api/tools/request_booking
//   POST /api/tools/request_order
//
// Each call is authenticated with the x-bololine-tool-secret header, checked
// with zod and saved as a `requests` row (status "new", call_id null). The
// post-call webhook links it to the call by provider_conversation_id and fills
// a missing callback number from caller ID. Nothing here sends a text or an
// email; owner alerts come in Milestone 3/4, behind the allowlist.

import { createHash, timingSafeEqual } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { OwnerAlertInput } from "../sms/owner-alert";
import type { ServerLogger } from "../server-logger";
import { cleanToken, normalizeLanguageCode } from "../text";
import { toUsE164 } from "../waitlist-schema";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const TOOL_NAMES = ["take_message", "request_booking", "request_order"] as const;
export type ToolName = (typeof TOOL_NAMES)[number];

const INVALID_REQUEST_MESSAGE =
  "Some details are missing or invalid. Ask the caller for the missing details and try again.";
const DB_ERROR_MESSAGE =
  "The request could not be saved right now. Apologize and tell the caller the owner will call back.";

const CONFIRMATION = {
  message: "The message was saved for the owner. Tell the caller the owner will get the message.",
  urgentMessage:
    "The urgent message was saved for the owner. Tell the caller the owner will get the message as soon as possible.",
  booking:
    "The booking request was saved. Tell the caller the business will confirm by text shortly. Do not say it is booked or confirmed.",
  order:
    "The order request was saved. Tell the caller the business will confirm by text shortly. Do not take payment.",
} as const;

export type ToolRequestDeps = {
  getDb: () => SupabaseClient | null;
  /** TOOL_WEBHOOK_SECRET. May arrive with stray quotes or angle brackets from a paste. */
  toolSecret: string | undefined;
  logger?: ServerLogger;
  /**
   * Owner alert text (Milestone 3.5). Optional: a failure here never fails the
   * tool call, and tests that do not pass it skip alerting.
   */
  notifyOwner?: (alert: OwnerAlertInput) => Promise<unknown> | void;
};

function json(status: number, body: Record<string, unknown>): Response {
  return Response.json(body, { status });
}

/** Constant-time compare (hashing first hides the length of the secret). */
function secretMatches(provided: string | null, expected: string): boolean {
  if (!provided) return false;
  const a = createHash("sha256").update(provided, "utf8").digest();
  const b = createHash("sha256").update(expected, "utf8").digest();
  return timingSafeEqual(a, b);
}

function isToolName(value: string): value is ToolName {
  return (TOOL_NAMES as readonly string[]).includes(value);
}

/** Blank or missing text becomes null. */
function optionalText(max: number) {
  return z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((value) => (value ? value : null));
}

/** US numbers become +1 E.164; other text is kept trimmed so nothing is lost. */
function normalizePhone(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return toUsE164(trimmed) ?? trimmed.slice(0, 40);
}

const commonShape = {
  business_id: z.string().regex(UUID_RE, "business_id must be a UUID"),
  conversation_id: z.string().trim().min(1).max(200),
  caller_name: optionalText(120),
  callback_number: optionalText(40),
  // Filled by ElevenLabs from the phone network (system__caller_id).
  caller_id: optionalText(40),
  language: z
    .string()
    .nullish()
    .transform((value) => normalizeLanguageCode(value)),
};

const messageSchema = z.object({
  ...commonShape,
  reason: z.string().trim().min(1).max(1000),
  urgent: z.boolean().optional().default(false),
});

const bookingSchema = z.object({
  ...commonShape,
  service: z.string().trim().min(1).max(200),
  preferred_day: z.string().trim().min(1).max(100),
  preferred_time: z.string().trim().min(1).max(100),
  notes: optionalText(1000),
});

const orderItemSchema = z.object({
  name: z.string().trim().min(1).max(200),
  quantity: z.number().int().min(1).max(99),
});

const orderSchema = z.object({
  ...commonShape,
  pickup_time: z.string().trim().min(1).max(120),
  items: z.array(orderItemSchema).min(1).max(50),
  notes: optionalText(1000),
});

type CommonFields = {
  businessId: string;
  conversationId: string;
  callerName: string | null;
  callbackNumber: string | null;
  language: string | null;
};

function toCommon(data: {
  business_id: string;
  conversation_id: string;
  caller_name: string | null;
  callback_number: string | null;
  caller_id: string | null;
  language: string | null;
}): CommonFields {
  return {
    businessId: data.business_id,
    conversationId: data.conversation_id,
    callerName: data.caller_name,
    // The number the caller gave wins; otherwise caller ID (system__caller_id).
    callbackNumber: normalizePhone(data.callback_number) ?? normalizePhone(data.caller_id),
    language: data.language,
  };
}

type ParsedRequest =
  | { kind: "message"; urgent: boolean; details: Record<string, unknown>; common: CommonFields }
  | { kind: "booking"; urgent: false; details: Record<string, unknown>; common: CommonFields }
  | { kind: "order"; urgent: false; details: Record<string, unknown>; common: CommonFields };

function parseToolBody(tool: ToolName, body: unknown): ParsedRequest | null {
  if (tool === "take_message") {
    const parsed = messageSchema.safeParse(body);
    if (!parsed.success) return null;
    const d = parsed.data;
    return {
      kind: "message",
      urgent: d.urgent,
      details: { reason: d.reason },
      common: toCommon(d),
    };
  }
  if (tool === "request_booking") {
    const parsed = bookingSchema.safeParse(body);
    if (!parsed.success) return null;
    const d = parsed.data;
    return {
      kind: "booking",
      urgent: false,
      details: {
        service: d.service,
        preferred_day: d.preferred_day,
        preferred_time: d.preferred_time,
        notes: d.notes,
      },
      common: toCommon(d),
    };
  }
  const parsed = orderSchema.safeParse(body);
  if (!parsed.success) return null;
  const d = parsed.data;
  return {
    kind: "order",
    urgent: false,
    details: {
      pickup_time: d.pickup_time,
      items: d.items.map((item) => ({ name: item.name, quantity: item.quantity })),
      notes: d.notes,
    },
    common: toCommon(d),
  };
}

function confirmationFor(parsed: ParsedRequest): string {
  if (parsed.kind === "message") {
    return parsed.urgent ? CONFIRMATION.urgentMessage : CONFIRMATION.message;
  }
  return parsed.kind === "booking" ? CONFIRMATION.booking : CONFIRMATION.order;
}

/**
 * Build the POST handler for /api/tools/[tool].
 *
 * Status codes:
 *   200  request saved; body.message is the confirmation for the agent to say
 *   400  invalid JSON or invalid fields (no insert)
 *   401  missing or wrong x-bololine-tool-secret (no database call)
 *   404  unknown tool name
 *   422  business_id does not exist (foreign key violation)
 *   500  database error
 *   503  TOOL_WEBHOOK_SECRET or Supabase is not configured
 */
export function createToolRequestHandler(deps: ToolRequestDeps) {
  const logger: ServerLogger = deps.logger ?? console;
  const expectedSecret = cleanToken(deps.toolSecret);

  return async function handleToolRequest(request: Request, tool: string): Promise<Response> {
    // 1. Authenticate before reading or touching anything.
    if (!expectedSecret) {
      logger.error("[tools] TOOL_WEBHOOK_SECRET is not configured; refusing tool call");
      return json(503, { ok: false, error: "not_configured" });
    }
    if (!secretMatches(request.headers.get("x-bololine-tool-secret"), expectedSecret)) {
      logger.warn(`[tools] rejected tool call "${tool.slice(0, 40)}" with a missing or wrong secret`);
      return json(401, { ok: false, error: "unauthorized" });
    }

    // 2. Tool name.
    if (!isToolName(tool)) {
      logger.warn(`[tools] unknown tool "${tool.slice(0, 40)}"`);
      return json(404, { ok: false, error: "unknown_tool" });
    }

    // 3. Body and fields.
    let body: unknown;
    try {
      body = JSON.parse(await request.text());
    } catch {
      logger.warn(`[tools] ${tool}: body is not valid JSON`);
      return json(400, { ok: false, error: "invalid_request", message: INVALID_REQUEST_MESSAGE });
    }
    const parsed = parseToolBody(tool, body);
    if (!parsed) {
      logger.warn(`[tools] ${tool}: invalid request fields`);
      return json(400, { ok: false, error: "invalid_request", message: INVALID_REQUEST_MESSAGE });
    }

    // 4. Save the request. call_id stays null until the post-call webhook links it.
    const db = deps.getDb();
    if (!db) {
      logger.error("[tools] Supabase is not configured; request NOT saved");
      return json(503, { ok: false, error: "not_configured", message: DB_ERROR_MESSAGE });
    }

    const inserted = await db
      .from("requests")
      .insert({
        business_id: parsed.common.businessId,
        call_id: null,
        provider_conversation_id: parsed.common.conversationId,
        kind: parsed.kind,
        caller_name: parsed.common.callerName,
        callback_number: parsed.common.callbackNumber,
        language: parsed.common.language,
        details: parsed.details,
        urgent: parsed.urgent,
        status: "new",
      })
      .select("id")
      .single();

    if (inserted.error) {
      if (inserted.error.code === "23503") {
        logger.warn(`[tools] ${tool}: unknown business_id ${parsed.common.businessId}`);
        return json(422, {
          ok: false,
          error: "unknown_business",
          message: "The request could not be saved for this business.",
        });
      }
      logger.error(`[tools] ${tool}: saving the request failed: ${inserted.error.message}`);
      return json(500, { ok: false, error: "database_error", message: DB_ERROR_MESSAGE });
    }

    // Owner alert text (M3.5). Best effort: the request is already saved, and
    // the allowlist gate lives in src/lib/sms, so no real caller is ever texted.
    const requestId = (inserted.data as { id?: unknown } | null)?.id;
    if (deps.notifyOwner && typeof requestId === "string" && requestId) {
      try {
        await deps.notifyOwner({
          businessId: parsed.common.businessId,
          requestId,
          kind: parsed.kind,
          callerName: parsed.common.callerName,
          callbackNumber: parsed.common.callbackNumber,
          urgent: parsed.urgent,
          details: parsed.details,
        });
      } catch (err) {
        logger.error(
          `[tools] ${tool}: owner alert failed: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    }

    return json(200, { ok: true, message: confirmationFor(parsed) });
  };
}
