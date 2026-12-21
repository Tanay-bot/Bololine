"use server";

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "../supabase/server";
import { requestOrigin } from "./origin";
import { safeNextPath } from "./redirect";
import { normalizeEmail } from "./validation";

export type LoginState =
  | { status: "idle" }
  | { status: "sent"; email: string }
  | { status: "error"; message: string; email: string };

/**
 * Email a magic sign-in link. shouldCreateUser: false means only emails an
 * admin already added can sign in. The callback checks public.users again.
 */
export async function sendLoginLink(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const rawEmail = String(formData.get("email") ?? "");
  const email = normalizeEmail(rawEmail);
  if (!email) {
    return { status: "error", message: "Enter a valid email address.", email: rawEmail.trim().slice(0, 200) };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { status: "error", message: "Sign-in is not set up yet. Please try again soon.", email };
  }

  const next = safeNextPath(formData.get("next"));
  const callback = new URL("/auth/callback", await requestOrigin());
  if (next) callback.searchParams.set("next", next);

  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: false, emailRedirectTo: callback.toString() },
  });
  if (error) {
    console.error("[auth] sign-in link failed:", error.message);
    if (error.status === 429) {
      return { status: "error", message: "Too many attempts. Wait a minute and try again.", email };
    }
    return {
      status: "error",
      message: "We could not send a link to that email. Check the address, or ask the BoloLine team to add you.",
      email,
    };
  }
  return { status: "sent", email };
}

/** Sign out of Supabase Auth and return to the sign-in page. */
export async function signOut(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  if (supabase) {
    try {
      await supabase.auth.signOut();
    } catch (err) {
      console.error("[auth] sign-out failed", err instanceof Error ? err.message : String(err));
    }
  }
  redirect("/login");
}
