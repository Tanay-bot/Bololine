import { describe, expect, it } from "vitest";
import { classifyLoginError, isSetupAuthError, loginErrorResult } from "@/lib/auth/login-errors";

describe("loginErrorResult", () => {
  it("asks to wait on rate limits (429 and rate limit codes)", () => {
    for (const error of [
      { status: 429, code: "over_email_send_rate_limit", message: "email rate limit exceeded" },
      { code: "over_request_rate_limit" },
      { status: 429 },
    ]) {
      const result = loginErrorResult(error);
      expect(result.kind).toBe("rate");
      expect(result.message).toMatch(/Too many attempts right now/);
    }
    expect(classifyLoginError({ status: 429, code: "over_email_send_rate_limit" }).reason).toBe(
      "name=none code=over_email_send_rate_limit status=429",
    );
  });

  it("explains the built-in email restriction with the team fallback", () => {
    const result = loginErrorResult({ status: 422, code: "email_address_not_authorized" });
    expect(result.kind).toBe("not_authorized");
    expect(result.message).toBe("This email cannot get a sign-in link yet. Ask the BoloLine team for a sign-in link.");
  });

  it("says the email is not on the list when the user does not exist or OTP is off", () => {
    for (const code of ["user_not_found", "otp_disabled", "signup_disabled"]) {
      const result = loginErrorResult({ code, status: 400 });
      expect(result.kind).toBe("not_invited");
      expect(result.message).toMatch(/not on the BoloLine list yet/);
    }
  });

  it("says to enter a valid email for invalid addresses", () => {
    expect(loginErrorResult({ code: "email_address_invalid", status: 400 }).message).toBe(
      "Enter a valid email address.",
    );
    expect(loginErrorResult({ code: "validation_failed", status: 400 }).message).toBe("Enter a valid email address.");
  });

  it("reports a setup problem for invalid keys, wrong hosts and unreachable projects", () => {
    for (const error of [
      { status: 401, message: "Invalid API key" },
      { status: 403, code: "no_authorization" },
      { code: "bad_jwt" },
      // Failed fetch in @supabase/auth-js: AuthRetryableFetchError with status 0.
      { name: "AuthRetryableFetchError", status: 0, message: "Failed to fetch" },
      // Non-JSON reply from a wrong host: AuthUnknownError without an HTTP status.
      { name: "AuthUnknownError", message: "Unexpected token <" },
      { status: 404, message: "Not Found" },
    ]) {
      const result = loginErrorResult(error);
      expect(result.kind).toBe("setup");
      expect(result.message).toBe("Sign-in is not set up yet. Please try again soon.");
      expect(isSetupAuthError(error)).toBe(true);
    }
  });

  it("keeps 5xx server errors and unknown errors as a retry message", () => {
    for (const error of [
      // A 500-599 reply arrives as AuthRetryableFetchError with that status.
      { name: "AuthRetryableFetchError", status: 502, message: "Bad Gateway" },
      { status: 500, code: "unexpected_failure" },
      {},
    ]) {
      const result = loginErrorResult(error);
      expect(result.kind).toBe("other");
      expect(result.message).toMatch(/We could not send a link to that email\. Try again in a minute\./);
      expect(isSetupAuthError(error)).toBe(false);
    }
    expect(classifyLoginError({}).reason).toBe("name=none code=none status=none");
  });

  it("classifies expired or reused links as link errors, not setup errors", () => {
    const expired = { name: "AuthApiError", status: 403, code: "otp_expired", message: "Email link is invalid or has expired" };
    expect(isSetupAuthError(expired)).toBe(false);
  });
});
