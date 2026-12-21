// Maps Supabase Auth errors from signInWithOtp to clear messages for the login
// form. Kept in its own pure file so the messages are easy to test.

export type LoginAuthErrorLike = {
  name?: string | null;
  code?: string | null;
  status?: number | null;
  message?: string | null;
};

export type LoginErrorResult = {
  message: string;
  /** Short technical note for the server log (name, code and HTTP status only). */
  reason: string;
};

const RATE_CODES = new Set(["over_email_send_rate_limit", "over_request_rate_limit"]);
const NOT_INVITED_CODES = new Set(["user_not_found", "otp_disabled", "signup_disabled"]);
const BAD_EMAIL_CODES = new Set(["email_address_invalid", "validation_failed"]);
const CONFIG_CODES = new Set(["no_authorization", "bad_jwt", "not_admin"]);
// Errors that mean the server's Supabase URL or key is wrong, or the project
// cannot be reached: failed fetch (status 0), a non-JSON reply (wrong host),
// an invalid API key (401), or 403/404.
const FETCH_ERROR_NAMES = new Set(["AuthRetryableFetchError", "AuthUnknownError"]);

const SETUP_MESSAGE = "Sign-in is not set up yet. Please try again soon.";

export function loginErrorResult(error: LoginAuthErrorLike): LoginErrorResult {
  const name = typeof error.name === "string" ? error.name : "";
  const code = typeof error.code === "string" ? error.code : "";
  const hasStatus = typeof error.status === "number";
  const status = hasStatus ? (error.status as number) : 0;
  const reason = `name=${name || "none"} code=${code || "none"} status=${hasStatus ? status : "none"}`;

  // Per-address (60 s) and per-project (2 per hour on the built-in mailer) limits.
  if (RATE_CODES.has(code) || status === 429) {
    return {
      reason,
      message: "Too many attempts right now. Wait a minute and try again. If it still fails, wait an hour.",
    };
  }
  // Supabase's built-in email service only sends to team addresses on the
  // Supabase organization, or custom SMTP / Send Email hook is missing.
  if (code === "email_address_not_authorized") {
    return {
      reason,
      message: "This email cannot get a sign-in link yet. Ask the BoloLine team to send you a sign-in link.",
    };
  }
  // Only emails an admin added to public.users can sign in (and they must
  // exist in this Supabase project's Auth users).
  if (NOT_INVITED_CODES.has(code)) {
    return {
      reason,
      message: "That email is not on the BoloLine list yet. Ask the BoloLine team to add you, then try again.",
    };
  }
  if (BAD_EMAIL_CODES.has(code)) {
    return { reason, message: "Enter a valid email address." };
  }
  // Wrong or rotated Supabase URL / publishable key, or the project is unreachable.
  if (
    FETCH_ERROR_NAMES.has(name) ||
    (hasStatus && status === 0) ||
    status === 401 ||
    status === 403 ||
    status === 404 ||
    CONFIG_CODES.has(code)
  ) {
    return { reason, message: SETUP_MESSAGE };
  }
  return {
    reason,
    message:
      "We could not send a link to that email. Try again in a minute. If it still fails, ask the BoloLine team to add you.",
  };
}
