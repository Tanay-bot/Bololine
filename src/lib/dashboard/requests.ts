// Pure helpers for requests (messages, bookings, orders) in the inbox and on
// the call detail page.

export type RequestKind = "message" | "booking" | "order";

export type RequestLike = {
  id: string;
  kind: string;
  status: string;
  urgent: boolean;
  created_at: string;
  caller_name: string | null;
  callback_number: string | null;
  language: string | null;
  details: Record<string, unknown> | null;
};

export const REQUEST_KIND_LABEL: Record<RequestKind, string> = {
  message: "Messages",
  booking: "Booking requests",
  order: "Order requests",
};

const KIND_ORDER: RequestKind[] = ["message", "booking", "order"];

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export type OrderItem = { name: string; quantity: number };

export function orderItems(details: Record<string, unknown> | null | undefined): OrderItem[] {
  const raw = details && Array.isArray(details.items) ? details.items : [];
  const items: OrderItem[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue;
    const row = entry as Record<string, unknown>;
    const name = text(row.name);
    if (!name) continue;
    const quantity = typeof row.quantity === "number" && row.quantity > 0 ? Math.floor(row.quantity) : 1;
    items.push({ name, quantity });
  }
  return items;
}

/** One-line plain-English summary of a request, for lists and cards. */
export function requestSummary(kind: string, details: Record<string, unknown> | null | undefined): string {
  const d = details ?? {};
  if (kind === "order") {
    const parts = orderItems(d).map((i) => `${i.name} ×${i.quantity}`);
    const pickup = text(d.pickup_time);
    const notes = text(d.notes);
    const pieces = [parts.join(", "), pickup ? `Pickup: ${pickup}` : "", notes ? `Note: ${notes}` : ""].filter(Boolean);
    return pieces.join(" · ") || "Order request";
  }
  if (kind === "booking") {
    const service = text(d.service);
    const day = text(d.preferred_day);
    const time = text(d.preferred_time);
    const when = [day, time].filter(Boolean).join(" at ");
    const notes = text(d.notes);
    const pieces = [service || "Booking request", when, notes ? `Note: ${notes}` : ""].filter(Boolean);
    return pieces.join(" · ");
  }
  const reason = text(d.reason);
  return reason || "Message for the owner";
}

export type RequestGroup<T extends RequestLike> = { kind: RequestKind; label: string; items: T[] };

/**
 * Group open requests by kind (messages, bookings, orders). Inside each group,
 * urgent requests come first, then newest first.
 */
export function groupOpenRequests<T extends RequestLike>(rows: T[]): RequestGroup<T>[] {
  const groups: RequestGroup<T>[] = [];
  for (const kind of KIND_ORDER) {
    const items = rows
      .filter((row) => row.kind === kind)
      .slice()
      .sort((a, b) => {
        if (a.urgent !== b.urgent) return a.urgent ? -1 : 1;
        return b.created_at.localeCompare(a.created_at);
      });
    if (items.length > 0) groups.push({ kind, label: REQUEST_KIND_LABEL[kind], items });
  }
  return groups;
}

/** Details object safe to store: plain object only. */
export function plainDetails(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}
