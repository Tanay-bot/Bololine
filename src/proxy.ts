import type { NextRequest } from "next/server";
import { updateSupabaseSession } from "@/lib/supabase/proxy";

// Next.js 16 renamed middleware.ts to proxy.ts. Only the owner dashboard and
// the admin area need a session refresh; the marketing site stays static.
export async function proxy(request: NextRequest) {
  return updateSupabaseSession(request);
}

export const config = {
  matcher: ["/dashboard/:path*", "/admin/:path*"],
};
