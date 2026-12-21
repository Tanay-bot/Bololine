import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { supabaseAuthConfig } from "./config";

// Cookie-based Supabase client for Server Components, Server Actions and Route
// Handlers. It uses the publishable (anon) key, so every query is subject to
// row-level security: an owner only sees their own business. Signing in sets
// the session in httpOnly cookies. Returns null when auth is not configured,
// so the build and local development work without Supabase keys.
export async function createSupabaseServerClient() {
  const config = supabaseAuthConfig();
  if (!config) return null;
  const cookieStore = await cookies();

  return createServerClient(config.url, config.key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // cookieStore.set throws when called from a Server Component. Safe to
          // ignore: the proxy refreshes the session and writes the cookies.
        }
      },
    },
  });
}
