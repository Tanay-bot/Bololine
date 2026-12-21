// Maps Supabase Auth errors to clear messages. Used by the login Server
// Action (sendLoginLink) and by the /auth/callback route (to tell a server
// setup problem apart from an expired link). Pure, so it is easy to test
// against the error shapes @supabase/auth-js builds in lib/fetch.js.

export type LoginAuthErrorLike = {
  name?: string | null;
  code?: string | null;
  status?: number | null;
  message?: string | null;
};

export type LoginErrorKind = "rate" | "not_authorized" | "not_invited" | "bad_email" | "setup" | "other";

export type LoginErrorResult = {
  kind: LoginErrorKind;
  message: string;
  /** Technical note for the server log (error name, code and HTTP status only). */
  reason: string;
};

const RATE_CODES = new Set(["over_email_send_rate_limit", "over_request_rate_limit"]);
const NOT_INVITED_CODES = new Set(["user_not_found", "otp_disabled", "signup_disabled"]);
const BAD_EMAIL_CODES = new Set(["email_address_invalid", "validation_failed"]);
const CONFIG_CODES = new Set(["no_authorization", "bad_jwt", "not_admin"]);

const SETUP_MESSAGE = "Sign-in is not set up yet. Please try again soon.";

export function classifyLoginError(error: LoginAuthErrorLike): LoginErrorResult {
  const name = typeof error.name === "string" ? error.name : "";
  const code = typeof error.code === "string" ? error.code : "";
  const hasStatus = typeof error.status === "number";
  const status = hasStatus ? (error.status as number) : 0;
  const reason = `name=${name || "none"} code=${code || "none"} status=${hasStatus ? status : "none"}`;

  // Per-address (60 s) and per-project (2 per hour on the built-in mailer) limits.
  if (RATE_CODES.has(code) || status === 429) {
    return {
      kind: "rate",
      reason,
      message: "Too many attempts right now. Wait a minute and try again. If it still fails, wait an hour.",
    };
  }
  // Supabase's built-in email service only sends to team addresses on the
  // Supabase organization, or custom SMTP / Send Email hook is missing.
  if (code === "email_address_not_authorized") {
    return {
      kind: "not_authorized",
      reason,
      message: "This email cannot get a sign-in link yet. Ask the BoloLine team for a sign-in link.",
    };
  }
  // Only emails an admin added to public.users can sign in (and they must
  // exist in this Supabase project's Auth users).
  if (NOT_INVITED_CODES.has(code)) {
    return {
      kind: "not_invited",
      reason,
      message: "That email is not on the BoloLine list yet. Ask the BoloLine team to add you, then try again.",
    };
  }
  if (BAD_EMAIL_CODES.has(code)) {
    return { kind: "bad_email", reason, message: "Enter a valid email address." };
  }
  // Server setup problem: failed fetch (status 0), a non-JSON reply from a
  // wrong host (AuthUnknownError with no HTTP status), an invalid key (401),
  // a 404, or a config error code. A plain 403 is NOT a setup problem:
  // Supabase uses 403 for an expired or reused link (code otp_expired).
  // A 5xx keeps the retry message: AuthRetryableFetchError carries 500-599.
  const nonJsonReply = name === "AuthUnknownError" && !hasStatus;
  if (
    (hasStatus && (status === 0 || status === 401 || status === 404)) ||
    nonJsonReply ||
    CONFIG_CODES.has(code)
  ) {
    return { kind: "setup", reason, message: SETUP_MESSAGE };
  }
  return {
    kind: "other",
    reason,
    message:
      "We could not send a link to that email. Try again in a minute. If it still fails, ask the BoloLine team to add you.",
  };
}

export function loginErrorResult(error: LoginAuthErrorLike): LoginErrorResult {
  return classifyLoginError(error);
}

/** True when the error means the server's Supabase URL/key is wrong or unreachable. */
export function isSetupAuthError(error: LoginAuthErrorLike): boolean {
  return classifyLoginError(error).kind === "setup";
}
