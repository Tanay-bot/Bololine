import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Server-only Supabase client using the service-role key. It bypasses
// row-level security, so it must never be imported from a client component
// (the "server-only" import above makes the build fail if it is).
//
// Returns null when Supabase isn't configured yet, so local development works
// before the team has created a Supabase project.

let client: SupabaseClient | null | undefined;

/**
 * The project URL must be just the origin, e.g. https://abcd.supabase.co.
 * People often paste it with a trailing slash or the REST path
 * (".../rest/v1/"), which makes every request fail with "Invalid path
 * specified in request URL". Strip those so a copy-paste slip still works.
 */
export function normalizeSupabaseUrl(raw: string): string {
  const trimmed = raw.trim().replace(/^["']|["']$/g, "");
  try {
    const u = new URL(trimmed);
    if (u.hostname.endsWith(".supabase.co")) return u.origin;
  } catch {
    // not a URL; fall through and let createClient report it
  }
  return trimmed.replace(/\/+$/, "").replace(/\/rest\/v1$/, "");
}

export function supabaseAdmin(): SupabaseClient | null {
  if (client !== undefined) return client;
  const rawUrl = process.env.SUPABASE_URL;
  const url = rawUrl ? normalizeSupabaseUrl(rawUrl) : undefined;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  client =
    url && key
      ? createClient(url, key, {
          auth: { persistSession: false, autoRefreshToken: false },
        })
      : null;
  return client;
}
