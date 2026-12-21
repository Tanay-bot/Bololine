import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSetupAuthError } from "@/lib/auth/login-errors";
import { destinationForRole, type Role } from "@/lib/auth/redirect";

// Sign-in callback for both kinds of email link:
//   * /auth/callback?code=...                    magic link from /login (PKCE)
//   * /auth/callback?token_hash=...&type=invite  owner invite link from /admin
// It sets the session cookies, then allows only accounts that have a
// public.users row. Anyone else is signed out with a friendly message. Owners
// land in /dashboard; team admins land in /admin.
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const fail = (reason: "link" | "not_invited" | "config") =>
    NextResponse.redirect(new URL(`/login?error=${reason}`, url.origin));

  if (url.searchParams.get("error")) return fail("link");

  const supabase = await createSupabaseServerClient();
  if (!supabase) return fail("config");

  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;

  let authError: { message: string } | null = null;
  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    authError = error;
  } else if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    authError = error;
  } else {
    return fail("link");
  }

  if (authError) {
    const info = authError as { name?: string; code?: string; status?: number; message?: string };
    console.warn(
      "[auth] callback could not verify the link:",
      `name=${info.name ?? "none"} code=${info.code ?? "none"} status=${info.status ?? "none"}`,
      info.message ?? "",
    );
    // Same classifier as the login form: a wrong, rotated or unreachable
    // Supabase URL/key is a setup problem (error=config); an expired or reused
    // link is reported as "link" so the page asks for a new one.
    return fail(isSetupAuthError(info) ? "config" : "link");
  }

  // Only emails an admin added to public.users may sign in.
  let userId: string | null = null;
  try {
    const { data } = await supabase.auth.getClaims();
    const sub = data?.claims?.sub;
    if (typeof sub === "string" && sub) userId = sub;
  } catch {
    userId = null;
  }

  let role: Role | null = null;
  if (userId) {
    const { data } = await supabase.from("users").select("role").eq("id", userId).maybeSingle();
    const value = (data as { role?: unknown } | null)?.role;
    if (value === "owner" || value === "team_admin") role = value;
  }

  if (!role) {
    try {
      await supabase.auth.signOut();
    } catch {
      // Signing out is best effort; the redirect still clears the page.
    }
    return fail("not_invited");
  }

  return NextResponse.redirect(
    new URL(destinationForRole(role, url.searchParams.get("next")), url.origin),
  );
}
