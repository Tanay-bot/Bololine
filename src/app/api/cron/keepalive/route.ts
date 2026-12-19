import { supabaseAdmin } from "@/lib/supabase-admin";

// Called once a day by Vercel Cron (see vercel.json). Free Supabase projects
// pause after about a week with no activity; this tiny read keeps the
// database awake so the waitlist never silently stops working.
//
// Vercel sends `Authorization: Bearer <CRON_SECRET>` when the CRON_SECRET
// environment variable is set, so nobody else can trigger it.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  const db = supabaseAdmin();
  if (!db) return Response.json({ ok: false, reason: "Supabase not configured" }, { status: 503 });

  const { count, error } = await db.from("waitlist_leads").select("id", { count: "exact", head: true });
  if (error) {
    console.error("[keepalive] Supabase query failed", error.message);
    return Response.json({ ok: false }, { status: 502 });
  }
  return Response.json({ ok: true, waitlist_leads: count ?? 0 });
}
