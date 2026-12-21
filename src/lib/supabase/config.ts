// Browser-safe Supabase settings for the auth clients (Milestone 3).
// No "server-only" import: the browser client and the proxy both use this file.
//
// NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY are safe to expose
// because row-level security protects the data. The publishable key
// (sb_publishable_...) works as the anon key; NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
// is accepted as an alias.

import { cleanToken } from "../text";

/**
 * The project URL must be just the origin, e.g. https://abcd.supabase.co.
 * People often paste it with a trailing slash or the REST path
 * (".../rest/v1/"), which makes every request fail with "Invalid path
 * specified in request URL". Strip those so a copy-paste slip still works.
 */
export function normalizeSupabaseUrl(raw: string): string {
  const trimmed = cleanToken(raw);
  try {
    const u = new URL(trimmed);
    if (u.hostname.endsWith(".supabase.co")) return u.origin;
  } catch {
    // not a URL; fall through and let the client report it
  }
  return trimmed.replace(/\/+$/, "").replace(/\/rest\/v1$/, "");
}

export type SupabaseAuthConfig = { url: string; key: string };

/** The URL and publishable key for Supabase Auth, or null when not set. */
export function supabaseAuthConfig(env: Record<string, string | undefined> = process.env): SupabaseAuthConfig | null {
  const rawUrl = (env.NEXT_PUBLIC_SUPABASE_URL || env.SUPABASE_URL || "").trim();
  const key = cleanToken(
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY || env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "",
  );
  if (!rawUrl || !key) return null;
  const url = normalizeSupabaseUrl(rawUrl);
  if (!/^https?:\/\//.test(url)) return null;
  return { url, key };
}
