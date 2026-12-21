// Post-call webhook logic for the voice platform (ElevenLabs by default).
//
// The route handler stays thin: it verifies the signature and normalizes the
// payload through the voice adapter, then this module saves the call and links
// any requests taken during the call. Every write is idempotent so a retried
// webhook never creates a second row: calls are upserted on
// provider_conversation_id, and request updates only touch rows that still
// need the link or the caller-ID callback number.
//
// Text messages are NOT sent here (Milestone 4, behind SMS_TEST_ALLOWLIST).

import type { SupabaseClient } from "@supabase/supabase-js";
import type { ServerLogger } from "../server-logger";
import {
  WebhookVerificationError,
  type CallOutcome,
  type NormalizedCall,
  type NormalizedFailure,
  type NormalizedPostCall,
  type VoicePlatform,
} from "../voice/types";

export type PostCallWebhookDeps = {
  voice: Pick<VoicePlatform, "verifyWebhook" | "parsePostCall">;
  getDb: () => SupabaseClient | null;
  logger?: ServerLogger;
};

type RequestKind = "message" | "booking" | "order";

// When a call has one or more saved requests, the call's outcome comes from
// the requests themselves. If there are several, the most specific request
// wins: an order or a booking is a stronger outcome than a plain message.
const OUTCOME_PRIORITY: readonly RequestKind[] = ["order", "booking", "message"];

function json(status: number, body: Record<string, unknown>): Response {
  return Response.json(body, { status });
}

/** Log a database failure and answer 500 so ElevenLabs retries (writes are idempotent). */
function dbError(logger: ServerLogger, what: string, message: string): Response {
  logger.error(`[webhook] ${what}: ${message}`);
  return json(500, { ok: false, error: "database_error" });
}

function deriveOutcome(kinds: readonly unknown[]): CallOutcome | null {
  const present = new Set(kinds.filter((k): k is string => typeof k === "string"));
  for (const kind of OUTCOME_PRIORITY) {
    if (present.has(kind)) return kind;
  }
  return null;
}

/** Short English summary for a call that never connected. */
function failureSummary(failureReason: string | null): string {
  const reason = (failureReason ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9_-]/g, "")
    .slice(0, 40);
  const line = reason
    ? `Call failed before it connected (${reason}).`
    : "Call failed before it connected.";
  return line.slice(0, 200);
}

type BusinessLookup = { businessId: string | null; error: string | null };

/**
 * Find the business for an incoming call. The agent id is the primary key
 * (phone_numbers.voice_agent_id); the BoloLine number that was called is the
 * fallback, in case the phone row was created before the agent was saved.
 */
async function resolveBusinessId(
  db: SupabaseClient,
  agentId: string,
  calledNumber: string | null,
): Promise<BusinessLookup> {
  const byAgent = await db
    .from("phone_numbers")
    .select("business_id")
    .eq("voice_agent_id", agentId)
    .limit(1)
    .maybeSingle();
  if (byAgent.error) return { businessId: null, error: byAgent.error.message };
  const agentRow = byAgent.data as unknown as { business_id?: unknown } | null;
  if (typeof agentRow?.business_id === "string" && agentRow.business_id) {
    return { businessId: agentRow.business_id, error: null };
  }
  if (!calledNumber) return { businessId: null, error: null };

  const byNumber = await db
    .from("phone_numbers")
    .select("business_id")
    .eq("e164_number", calledNumber)
    .limit(1)
    .maybeSingle();
  if (byNumber.error) return { businessId: null, error: byNumber.error.message };
  const numberRow = byNumber.data as unknown as { business_id?: unknown } | null;
  if (typeof numberRow?.business_id === "string" && numberRow.business_id) {
    return { businessId: numberRow.business_id, error: null };
  }
  return { businessId: null, error: null };
}

async function handleCall(
  db: SupabaseClient,
  event: NormalizedCall,
  logger: ServerLogger,
): Promise<Response> {
  const resolved = await resolveBusinessId(db, event.agentId, event.calledNumber);
  if (resolved.error) return dbError(logger, "phone_numbers lookup failed", resolved.error);
  const businessId = resolved.businessId;
  if (!businessId) {
    logger.warn(
      `[webhook] no business for agent ${event.agentId} (conversation ${event.providerConversationId}); call ignored`,
    );
    return json(200, { ok: true, ignored: "unknown_agent" });
  }

  // Requests saved during the call carry the provider conversation id. The
  // requests decide the outcome when data collection missed or misread it.
  const reqResult = await db
    .from("requests")
    .select("kind")
    .eq("business_id", businessId)
    .eq("provider_conversation_id", event.providerConversationId);
  if (reqResult.error) return dbError(logger, "requests lookup failed", reqResult.error.message);
  const requestRows = (reqResult.data ?? []) as unknown as { kind?: unknown }[];
  const outcome: CallOutcome = deriveOutcome(requestRows.map((row) => row.kind)) ?? event.outcome;

  // Upsert on provider_conversation_id: a replayed webhook updates the same
  // row and never adds a second one.
  const upsertResult = await db
    .from("calls")
    .upsert(
      {
        business_id: businessId,
        provider_conversation_id: event.providerConversationId,
        caller_number: event.callerNumber,
        started_at: event.startedAt,
        duration_seconds: event.durationSeconds,
        language: event.language,
        outcome,
        summary_en: event.summaryEn,
        transcript: event.transcript,
      },
      { onConflict: "provider_conversation_id" },
    )
    .select("id")
    .single();
  if (upsertResult.error) return dbError(logger, "calls upsert failed", upsertResult.error.message);
  const callRow = upsertResult.data as unknown as { id?: unknown } | null;
  const callId = callRow?.id;
  if (typeof callId !== "string" || !callId) {
    logger.error("[webhook] calls upsert returned no id");
    return json(500, { ok: false, error: "database_error" });
  }

  // A forwarding test (M3.3) places a call from the BoloLine number to the
  // owner's phone. When the carrier forwards it back, the agent answers and
  // the call arrives with the BoloLine number as both the caller and the
  // called number. That marks the forwarding test as done.
  if (event.callerNumber && event.calledNumber && event.callerNumber === event.calledNumber) {
    const mark = await db
      .from("phone_numbers")
      .update({ forwarding_tested_at: new Date().toISOString() })
      .eq("business_id", businessId)
      .eq("e164_number", event.calledNumber);
    if (mark.error) {
      logger.error(`[webhook] forwarding_tested_at update failed: ${mark.error.message}`);
    }
  }

  // Link requests to the call. Only rows whose call_id is still null are
  // touched, so a replay changes nothing.
  const linkResult = await db
    .from("requests")
    .update({ call_id: callId })
    .eq("business_id", businessId)
    .eq("provider_conversation_id", event.providerConversationId)
    .is("call_id", null);
  if (linkResult.error) return dbError(logger, "linking requests failed", linkResult.error.message);

  // A request without a callback number uses caller ID (spec Flow 3).
  if (event.callerNumber) {
    const callbackResult = await db
      .from("requests")
      .update({ callback_number: event.callerNumber })
      .eq("business_id", businessId)
      .eq("provider_conversation_id", event.providerConversationId)
      .is("callback_number", null);
    if (callbackResult.error) {
      return dbError(
        logger,
        "saving caller-ID callback number failed",
        callbackResult.error.message,
      );
    }
  }

  // A request with no usable language takes the call's detected language
  // (M4 caller texts go out in the request's language).
  if (event.language) {
    const languageResult = await db
      .from("requests")
      .update({ language: event.language })
      .eq("business_id", businessId)
      .eq("provider_conversation_id", event.providerConversationId)
      .is("language", null);
    if (languageResult.error) {
      return dbError(logger, "saving the request language failed", languageResult.error.message);
    }
  }

  return json(200, { ok: true, call_id: callId, outcome });
}

async function handleFailure(
  db: SupabaseClient,
  event: NormalizedFailure,
  logger: ServerLogger,
): Promise<Response> {
  const resolved = await resolveBusinessId(db, event.agentId, event.calledNumber);
  if (resolved.error) return dbError(logger, "phone_numbers lookup failed", resolved.error);
  const businessId = resolved.businessId;
  if (!businessId) {
    logger.warn(
      `[webhook] no business for agent ${event.agentId} (conversation ${event.providerConversationId}); failure ignored`,
    );
    return json(200, { ok: true, ignored: "unknown_agent" });
  }

  // ignoreDuplicates: a retry, or a failure event that races with a real
  // transcription, never overwrites an existing call row and never duplicates.
  const result = await db.from("calls").upsert(
    {
      business_id: businessId,
      provider_conversation_id: event.providerConversationId,
      caller_number: event.callerNumber,
      outcome: "failed",
      summary_en: failureSummary(event.failureReason),
    },
    { onConflict: "provider_conversation_id", ignoreDuplicates: true },
  );
  if (result.error) return dbError(logger, "failed-call upsert failed", result.error.message);
  return json(200, { ok: true, failed: true });
}

/**
 * Build the POST handler for /api/webhooks/elevenlabs.
 *
 * Status codes:
 *   200  saved (or acknowledged and ignored: unknown agent, other event types)
 *   400  correctly signed, but the body is not valid JSON or not a valid payload
 *   401  missing/stale/bad signature, or webhook secret not configured
 *   500  database or unexpected error (ElevenLabs retries; writes are idempotent)
 *   503  Supabase is not configured
 */
export function createPostCallWebhookHandler(deps: PostCallWebhookDeps) {
  const logger: ServerLogger = deps.logger ?? console;

  return async function handlePostCallWebhook(request: Request): Promise<Response> {
    let rawBody: string;
    try {
      rawBody = await request.text();
    } catch {
      logger.warn("[webhook] could not read request body");
      return json(400, { ok: false, error: "invalid_body" });
    }

    let payload: unknown;
    try {
      payload = await deps.voice.verifyWebhook(rawBody, request.headers);
    } catch (err) {
      if (err instanceof WebhookVerificationError) {
        // Log the reason only; never the body, header or secret.
        logger.warn(`[webhook] rejected ElevenLabs webhook: ${err.reason}`);
        const status = err.reason === "invalid_json" ? 400 : 401;
        return json(status, { ok: false, error: err.reason });
      }
      const message = err instanceof Error ? err.message : String(err);
      logger.error(`[webhook] webhook verification failed: ${message}`);
      return json(500, { ok: false, error: "verification_failed" });
    }

    let event: NormalizedPostCall;
    try {
      event = deps.voice.parsePostCall(payload);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      logger.warn(`[webhook] invalid post-call payload: ${message}`);
      return json(400, { ok: false, error: "invalid_payload" });
    }

    if (event.kind === "ignored") {
      return json(200, { ok: true, ignored: event.eventType });
    }

    const db = deps.getDb();
    if (!db) {
      logger.error("[webhook] Supabase is not configured; post-call webhook cannot be saved");
      return json(503, { ok: false, error: "not_configured" });
    }

    if (event.kind === "failure") {
      return handleFailure(db, event, logger);
    }
    return handleCall(db, event, logger);
  };
}
