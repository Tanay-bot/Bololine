import "server-only";

// Emails the team inbox through Resend's HTTP API (free tier: 100/day).
// Email rather than SMS on purpose: texts from an unregistered number get
// filtered by carriers until A2P 10DLC registration is approved.
// A failure here is logged and never blocks the caller.

/** Send one email through Resend. Returns false (and logs) when unset or on failure. */
export async function sendEmail(to: string[], subject: string, text: string): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  const recipients = to.map((s) => s.trim()).filter(Boolean);
  if (!apiKey || recipients.length === 0) {
    console.info(`[notify] email skipped (RESEND_API_KEY unset or no recipient): ${subject}`);
    return false;
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.NOTIFY_FROM_EMAIL || "BoloLine <onboarding@resend.dev>",
        to: recipients,
        subject,
        text,
      }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) {
      console.error(`[notify] Resend responded ${res.status}: ${await res.text()}`);
      return false;
    }
    return true;
  } catch (err) {
    console.error("[notify] email failed", err);
    return false;
  }
}

export async function emailTeam(subject: string, text: string): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.TEAM_NOTIFY_EMAIL;
  if (!apiKey || !to) {
    console.info(`[notify] email skipped (RESEND_API_KEY or TEAM_NOTIFY_EMAIL unset): ${subject}`);
    return false;
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.NOTIFY_FROM_EMAIL || "BoloLine <onboarding@resend.dev>",
        to: to.split(",").map((s) => s.trim()).filter(Boolean),
        subject,
        text,
      }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) {
      console.error(`[notify] Resend responded ${res.status}: ${await res.text()}`);
      return false;
    }
    return true;
  } catch (err) {
    console.error("[notify] email failed", err);
    return false;
  }
}
