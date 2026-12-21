import { after } from "next/server";
import { notifyOwnerAlert } from "@/lib/sms/owner-alert";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { createToolRequestHandler } from "@/lib/tools/handle";

// Server tools the voice agent calls during a call:
// /api/tools/take_message, /api/tools/request_booking, /api/tools/request_order.
// The secret check, field validation and insert live in src/lib/tools/handle.ts.
// After a request is saved, an owner alert text goes out through src/lib/sms
// (allowlist-only until texting registration is approved). The alert runs in
// after() so the voice agent gets its spoken confirmation right away, even
// when Twilio is slow or down.
export async function POST(request: Request, context: { params: Promise<{ tool: string }> }) {
  const { tool } = await context.params;
  const handle = createToolRequestHandler({
    getDb: () => supabaseAdmin(),
    toolSecret: process.env.TOOL_WEBHOOK_SECRET,
    logger: console,
    notifyOwner: (alert) => {
      after(async () => {
        try {
          await notifyOwnerAlert({ getDb: () => supabaseAdmin(), env: process.env, logger: console }, alert);
        } catch (err) {
          console.error("[tools] owner alert failed:", err instanceof Error ? err.message : String(err));
        }
      });
    },
  });
  return handle(request, tool);
}
