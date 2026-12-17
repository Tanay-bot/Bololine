import { isProbablyBot, isTrackedEvent, recordEvent } from "@/lib/analytics";

// Receives navigator.sendBeacon() pings from src/instrumentation-client.ts.
// waitlist_signup is recorded server-side only, so it can't be faked here.
const CLIENT_EVENTS = new Set(["page_view", "demo_tap"]);

export async function POST(request: Request) {
  if (isProbablyBot(request.headers.get("user-agent"))) {
    return new Response(null, { status: 204 });
  }
  let body: unknown;
  try {
    body = JSON.parse(await request.text());
  } catch {
    return new Response(null, { status: 400 });
  }
  const { event, path, referrer } = (body ?? {}) as Record<string, unknown>;
  if (!isTrackedEvent(event) || !CLIENT_EVENTS.has(event) || typeof path !== "string" || !path.startsWith("/")) {
    return new Response(null, { status: 400 });
  }
  await recordEvent(event, path, typeof referrer === "string" ? referrer : null);
  return new Response(null, { status: 204 });
}
