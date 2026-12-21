// Owner alert texts (task M3.5). Called after a server tool saves a request.
// The alert goes to the business owner's phone (public.users.phone, fallback
// phone_numbers.owner_forwarding_number). sendSms() enforces the STOP list and
// the SMS_TEST_ALLOWLIST gate, so until texting is approved only allowlisted
// team phones get a real text; every other attempt is saved as
// status='blocked_allowlist' and skipped.

import type { ServerLogger } from "../server-logger";
import { ownerAlertBody, type AlertKind } from "./templates";
import { sendSms, type SendSmsResult, type SmsDeps } from "./send";

export type OwnerAlertInput = {
  businessId: string;
  requestId: string;
  kind: AlertKind;
  callerName?: string | null;
  callbackNumber?: string | null;
  urgent?: boolean;
  details?: Record<string, unknown> | null;
};

export type OwnerAlertResult = SendSmsResult | { status: "skipped"; reason: "no_recipient" };

export async function notifyOwnerAlert(deps: SmsDeps, input: OwnerAlertInput): Promise<OwnerAlertResult> {
  const logger: ServerLogger = deps.logger ?? console;
  const db = deps.getDb();
  if (!db) {
    logger.error("[sms] owner alert skipped: no database");
    return { status: "failed", reason: "no_database" };
  }

  const { data: business, error: businessError } = await db
    .from("businesses")
    .select("name")
    .eq("id", input.businessId)
    .maybeSingle();
  if (businessError) {
    logger.error("[sms] owner alert: business lookup failed:", businessError.message);
    return { status: "failed", reason: "db_error" };
  }
  const businessName = (business as { name?: unknown } | null)?.name;
  if (typeof businessName !== "string" || !businessName) return { status: "skipped", reason: "no_recipient" };

  // The owner's phone. Owners belong to exactly one business.
  let recipient: string | null = null;
  const owners = await db
    .from("users")
    .select("phone")
    .eq("business_id", input.businessId)
    .eq("role", "owner")
    .limit(5);
  if (owners.error) {
    logger.error("[sms] owner alert: owner lookup failed:", owners.error.message);
  } else {
    for (const row of (owners.data ?? []) as { phone?: unknown }[]) {
      if (typeof row.phone === "string" && row.phone.trim()) {
        recipient = row.phone.trim();
        break;
      }
    }
  }

  if (!recipient) {
    const phoneRow = await db
      .from("phone_numbers")
      .select("owner_forwarding_number")
      .eq("business_id", input.businessId)
      .limit(1)
      .maybeSingle();
    const forwarding = (phoneRow.data as { owner_forwarding_number?: unknown } | null)?.owner_forwarding_number;
    if (typeof forwarding === "string" && forwarding.trim()) recipient = forwarding.trim();
  }

  if (!recipient) {
    logger.warn(`[sms] owner alert skipped: no owner phone on file for business ${input.businessId}`);
    return { status: "skipped", reason: "no_recipient" };
  }

  const body = ownerAlertBody({
    businessName,
    kind: input.kind,
    callerName: input.callerName,
    callbackNumber: input.callbackNumber,
    urgent: input.urgent,
    details: input.details,
  });

  return sendSms(deps, {
    businessId: input.businessId,
    to: recipient,
    body,
    purpose: "owner_alert",
    language: "en",
    requestId: input.requestId,
  });
}
