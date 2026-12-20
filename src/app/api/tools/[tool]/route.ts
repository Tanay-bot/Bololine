import { supabaseAdmin } from "@/lib/supabase-admin";
import { createToolRequestHandler } from "@/lib/tools/handle";

// Server tools the voice agent calls during a call:
// /api/tools/take_message, /api/tools/request_booking, /api/tools/request_order.
// The secret check, field validation and insert live in src/lib/tools/handle.ts.
export async function POST(request: Request, context: { params: Promise<{ tool: string }> }) {
  const { tool } = await context.params;
  const handle = createToolRequestHandler({
    getDb: () => supabaseAdmin(),
    toolSecret: process.env.TOOL_WEBHOOK_SECRET,
    logger: console,
  });
  return handle(request, tool);
}
