import "server-only";
import { supabaseAdmin } from "./supabase-admin";

// First-party, cookie-free counters for the pitch slides: page views,
// demo-number taps and waitlist sign-ups. No IP addresses are stored.

export const TRACKED_EVENTS = ["page_view", "demo_tap", "waitlist_signup"] as const;
export type TrackedEvent = (typeof TRACKED_EVENTS)[number];

export function isTrackedEvent(value: unknown): value is TrackedEvent {
  return typeof value === "string" && (TRACKED_EVENTS as readonly string[]).includes(value);
}

const BOT_UA = /bot|crawl|spider|slurp|lighthouse|headless|preview|facebookexternalhit|curl|wget/i;

export function isProbablyBot(userAgent: string | null): boolean {
  return !userAgent || BOT_UA.test(userAgent);
}

export async function recordEvent(event: TrackedEvent, path: string | null, referrer?: string | null) {
  const db = supabaseAdmin();
  if (!db) return;
  const { error } = await db.from("analytics_events").insert({
    event,
    path: path?.slice(0, 200) ?? null,
    referrer: referrer?.slice(0, 300) || null,
  });
  if (error) console.error("[analytics] insert failed", error.message);
}
