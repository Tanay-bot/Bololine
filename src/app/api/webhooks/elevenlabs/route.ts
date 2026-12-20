import { supabaseAdmin } from "@/lib/supabase-admin";
import { voice } from "@/lib/voice";
import { createPostCallWebhookHandler } from "@/lib/webhooks/post-call";

// ElevenLabs post-call webhook: post_call_transcription and
// call_initiation_failure. Signature verification, parsing and idempotent
// saving live in src/lib/webhooks/post-call.ts. A bad signature gets 401 and
// touches nothing.
export async function POST(request: Request) {
  const handle = createPostCallWebhookHandler({
    voice,
    getDb: () => supabaseAdmin(),
    logger: console,
  });
  return handle(request);
}
