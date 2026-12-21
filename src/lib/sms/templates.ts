// Text message templates. Milestone 3 uses only ownerAlertBody (owner alerts
// are always English). Caller texts in six languages arrive in Milestone 4.

export type AlertKind = "message" | "booking" | "order";

/** Keep a text under one GSM segment where possible. */
export function clipSms(text: string, max = 160): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, Math.max(0, max - 3)).trimEnd()}...`;
}

function asText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function orderSummary(details: Record<string, unknown>): string {
  const items = Array.isArray(details.items) ? details.items : [];
  const parts: string[] = [];
  for (const item of items) {
    if (!item || typeof item !== "object") continue;
    const row = item as Record<string, unknown>;
    const name = asText(row.name);
    const qty = typeof row.quantity === "number" && row.quantity > 0 ? row.quantity : 1;
    if (name) parts.push(`${name} x${qty}`);
  }
  let text = parts.slice(0, 3).join(", ");
  if (parts.length > 3) text += ` +${parts.length - 3} more`;
  const pickup = asText(details.pickup_time);
  if (pickup) text = text ? `${text}. Pickup ${pickup}.` : `Pickup ${pickup}.`;
  return text;
}

function bookingSummary(details: Record<string, unknown>): string {
  const service = asText(details.service);
  const day = asText(details.preferred_day);
  const time = asText(details.preferred_time);
  const when = [day, time].filter(Boolean).join(" ");
  if (service && when) return `${service} - ${when}.`;
  return service ? `${service}.` : when ? `Preferred time: ${when}.` : "";
}

function messageSummary(details: Record<string, unknown>): string {
  return asText(details.reason);
}

const LABEL: Record<AlertKind, string> = {
  message: "new message",
  booking: "new booking request",
  order: "new order request",
};

/**
 * One owner alert in English: business, kind, caller name and number, and a
 * one-line summary. Example:
 * "Spice Garden: new order request from Tanay (+12815550100). Butter Chicken x1. Pickup 5:00 PM."
 */
export function ownerAlertBody(input: {
  businessName: string;
  kind: AlertKind;
  callerName?: string | null;
  callbackNumber?: string | null;
  urgent?: boolean;
  details?: Record<string, unknown> | null;
}): string {
  const business = input.businessName.trim() || "BoloLine";
  const who = input.callerName?.trim() || "a caller";
  const phone = input.callbackNumber?.trim();
  const details = input.details ?? {};
  const summary =
    input.kind === "order"
      ? orderSummary(details)
      : input.kind === "booking"
        ? bookingSummary(details)
        : messageSummary(details);
  const head = `${input.urgent ? "URGENT " : ""}${business}: ${LABEL[input.kind]} from ${who}${
    phone ? ` (${phone})` : ""
  }.`;
  return clipSms(summary ? `${head} ${summary}` : head, 160);
}
