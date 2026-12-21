import { createBrowserClient } from "@supabase/ssr";
import { supabaseAuthConfig } from "./config";

// Browser Supabase client using the publishable (anon) key. Safe to expose:
// row-level security protects the data. createBrowserClient keeps one instance
// per page and stores the session in cookies, so the server sees the same
// session. Deliberately does NOT import "server-only".
export function createSupabaseBrowserClient() {
  const config = supabaseAuthConfig({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  });
  if (!config) return null;
  return createBrowserClient(config.url, config.key);
}
