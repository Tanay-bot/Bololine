import { describe, expect, it } from "vitest";
import { loginErrorResult } from "@/lib/auth/login-errors";

describe("loginErrorResult", () => {
  it("asks to wait on rate limits (429 and rate limit codes)", () => {
    for (const error of [
      { status: 429, code: "over_email_send_rate_limit", message: "email rate limit exceeded" },
      { code: "over_request_rate_limit" },
      { status: 429 },
    ]) {
      const result = loginErrorResult(error);
      expect(result.message).toMatch(/Too many attempts right now/);
    }
    expect(loginErrorResult({ status: 429, code: "over_email_send_rate_limit" }).reason).toBe(
      "name=none code=over_email_send_rate_limit status=429",
    );
  });

  it("explains the built-in email restriction with the team fallback", () => {
    const result = loginErrorResult({ status: 422, code: "email_address_not_authorized" });
    expect(result.message).toBe(
      "This email cannot get a sign-in link yet. Ask the BoloLine team to send you a sign-in link.",
    );
  });

  it("says the email is not on the list when the user does not exist or OTP is off", () => {
    for (const code of ["user_not_found", "otp_disabled", "signup_disabled"]) {
      expect(loginErrorResult({ code, status: 400 }).message).toMatch(/not on the BoloLine list yet/);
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
      { status: 0, name: "AuthRetryableFetchError", message: "Failed to fetch" },
      { name: "AuthRetryableFetchError", message: "fetch failed" },
      { name: "AuthUnknownError", message: "Unexpected token <" },
      { status: 404, message: "Not Found" },
    ]) {
      expect(loginErrorResult(error).message).toBe("Sign-in is not set up yet. Please try again soon.");
    }
  });

  it("falls back to a retry message for server errors and unknown errors", () => {
    for (const error of [
      { status: 500, code: "unexpected_failure" },
      { status: 502 },
      {},
    ]) {
      const result = loginErrorResult(error);
      expect(result.message).toMatch(/We could not send a link to that email\. Try again in a minute\./);
    }
    expect(loginErrorResult({}).reason).toBe("name=none code=none status=none");
  });
});
