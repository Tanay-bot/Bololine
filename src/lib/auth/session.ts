import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "../supabase/server";
import { homeForRole, type Role } from "./redirect";

// Data access layer for the signed-in user. Every dashboard page, admin page
// and Server Action calls one of these helpers: the proxy only refreshes the
// session, and rendering checks alone are not a security boundary.
//
// The session is verified with auth.getClaims() (signature checked), and the
// profile row in public.users decides the role. An auth account without a
// public.users row gets no access.

export type Viewer = {
  id: string;
  email: string | null;
  role: Role;
  businessId: string | null;
  businessName: string | null;
  businessTimezone: string;
};

export type OwnerViewer = Viewer & { role: "owner"; businessId: string };
export type AdminViewer = Viewer & { role: "team_admin" };

function isRole(value: unknown): value is Role {
  return value === "owner" || value === "team_admin";
}

/**
 * The signed-in user with a profile, or null. Cached per request, so the
 * guarded shell and the page inside it share one claims + profile + business
 * lookup instead of repeating it.
 */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  let userId: string | null = null;
  try {
    const { data, error } = await supabase.auth.getClaims();
    const sub = data?.claims?.sub;
    if (!error && typeof sub === "string" && sub) userId = sub;
  } catch {
    userId = null;
  }
  if (!userId) return null;

  const { data: profile, error: profileError } = await supabase
    .from("users")
    .select("id, email, role, business_id")
    .eq("id", userId)
    .maybeSingle();
  if (profileError) {
    console.error("[auth] profile lookup failed", profileError.message);
    return null;
  }
  const row = profile as { id?: unknown; email?: unknown; role?: unknown; business_id?: unknown } | null;
  if (!row || typeof row.id !== "string" || !isRole(row.role)) return null;
  const businessId = typeof row.business_id === "string" && row.business_id ? row.business_id : null;

  let businessName: string | null = null;
  let businessTimezone = "America/Chicago";
  if (businessId) {
    const { data: biz } = await supabase
      .from("businesses")
      .select("name, timezone")
      .eq("id", businessId)
      .maybeSingle();
    const b = biz as { name?: unknown; timezone?: unknown } | null;
    if (b && typeof b.name === "string") businessName = b.name;
    if (b && typeof b.timezone === "string" && b.timezone) businessTimezone = b.timezone;
  }

  return {
    id: row.id,
    email: typeof row.email === "string" ? row.email : null,
    role: row.role,
    businessId,
    businessName,
    businessTimezone,
  };
});

/** Owner area guard: signed out -> /login; team admins -> /admin. */
export async function requireOwner(): Promise<OwnerViewer> {
  const viewer = await getViewer();
  if (!viewer) redirect("/login");
  if (viewer.role !== "owner" || !viewer.businessId) redirect(homeForRole(viewer.role));
  return viewer as OwnerViewer;
}

/** Admin area guard: signed out -> /login; owners -> /dashboard. */
export async function requireAdmin(): Promise<AdminViewer> {
  const viewer = await getViewer();
  if (!viewer) redirect("/login");
  if (viewer.role !== "team_admin") redirect(homeForRole(viewer.role));
  return viewer as AdminViewer;
}

/** Full account for admin helpers that need the email (returns null when signed out). */
export async function getAuthUser(): Promise<User | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;
  try {
    const { data } = await supabase.auth.getUser();
    return data.user ?? null;
  } catch {
    return null;
  }
}
