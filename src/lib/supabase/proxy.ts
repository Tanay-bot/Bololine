import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseAuthConfig } from "./config";

// Refreshes the Supabase Auth session for the owner and admin areas, and sends
// signed-out visitors to /login. Runs in src/proxy.ts for /dashboard and
// /admin only, so marketing pages stay static and never touch Supabase.
//
// This is a convenience gate, not the security boundary: every page and every
// Server Action checks the session itself (src/lib/auth/session.ts).
export async function updateSupabaseSession(request: NextRequest): Promise<NextResponse> {
  const config = supabaseAuthConfig();
  if (!config) return NextResponse.next({ request });

  let response = NextResponse.next({ request });

  const supabase = createServerClient(config.url, config.key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
        // Cache headers from Supabase keep a refreshed session out of CDN caches.
        if (headers) {
          for (const [key, value] of Object.entries(headers)) response.headers.set(key, String(value));
        }
      },
    },
  });

  let signedIn = false;
  try {
    // getClaims() verifies the JWT signature. Never trust getSession() here.
    const { data, error } = await supabase.auth.getClaims();
    signedIn = !error && typeof data?.claims?.sub === "string";
  } catch {
    signedIn = false;
  }

  if (signedIn) return response;

  const url = request.nextUrl.clone();
  const from = `${request.nextUrl.pathname}${request.nextUrl.search}`;
  url.pathname = "/login";
  url.search = "";
  if (from.startsWith("/dashboard") || from.startsWith("/admin")) url.searchParams.set("next", from);
  const redirect = NextResponse.redirect(url);
  for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
  return redirect;
}
