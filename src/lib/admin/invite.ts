import "server-only";
import { normalizeEmail } from "../auth/validation";
import { sendEmail } from "../notify";
import { supabaseAdmin } from "../supabase-admin";

// Invite a business owner (task M3.4).
//
// Why not auth.admin.inviteUserByEmail? Its link cannot use PKCE, so Supabase
// sends the session back in the URL hash (#access_token=...). A server route
// handler never sees the hash, and @supabase/ssr's browser client rejects
// hash tokens because it expects PKCE. Instead we call generateLink(), take
// its hashed_token and build our own /auth/callback?token_hash=...&type=invite
// link, which the callback verifies on the server with verifyOtp(). The owner
// then has a normal cookie session. The link works in any browser, once.

export type InviteOutcome =
  | { ok: true; emailed: boolean; inviteUrl: string }
  | { ok: false; message: string };

type LinkResult = { ok: true; userId: string; hashedToken: string } | { ok: false; message: string };

async function generateLink(
  db: NonNullable<ReturnType<typeof supabaseAdmin>>,
  type: "invite" | "magiclink",
  email: string,
  origin: string,
): Promise<LinkResult> {
  const res = await db.auth.admin.generateLink({
    type,
    email,
    options: { redirectTo: `${origin}/auth/callback?next=/dashboard` },
  });
  if (res.error) return { ok: false, message: res.error.message };
  const data = res.data as unknown as {
    user?: { id?: string } | null;
    properties?: { hashed_token?: string } | null;
  } | null;
  const userId = data?.user?.id;
  const hashedToken = data?.properties?.hashed_token;
  if (!userId || !hashedToken) return { ok: false, message: "The sign-in link could not be created." };
  return { ok: true, userId, hashedToken };
}

export async function inviteOwnerForBusiness(input: {
  businessId: string;
  email: string;
  businessName: string;
  origin: string;
}): Promise<InviteOutcome> {
  const email = normalizeEmail(input.email);
  if (!email) return { ok: false, message: "Enter a valid email address." };

  const db = supabaseAdmin();
  if (!db) return { ok: false, message: "The database is not connected." };

  // One profile per email: an email already on the team cannot be added again.
  const existing = await db.from("users").select("id").eq("email", email).maybeSingle();
  if (existing.error) return { ok: false, message: `Could not check that email: ${existing.error.message}` };
  if (existing.data) return { ok: false, message: "That email is already on the BoloLine team." };

  // New email -> invite link. Existing auth user (no profile) -> magic link.
  let link = await generateLink(db, "invite", email, input.origin);
  let linkType: "invite" | "magiclink" = "invite";
  if (!link.ok) {
    const fallback = await generateLink(db, "magiclink", email, input.origin);
    if (!fallback.ok) return { ok: false, message: `Could not create the sign-in link: ${fallback.message}` };
    link = fallback;
    linkType = "magiclink";
  }

  const inserted = await db.from("users").insert({
    id: link.userId,
    email,
    role: "owner",
    business_id: input.businessId,
  });
  if (inserted.error) {
    return {
      ok: false,
      message:
        inserted.error.code === "23505"
          ? "That email is already added to an account."
          : `Could not save the owner profile: ${inserted.error.message}`,
    };
  }

  const inviteUrl = `${input.origin}/auth/callback?token_hash=${encodeURIComponent(link.hashedToken)}&type=${linkType}&next=%2Fdashboard`;
  const emailed = await sendEmail(
    [email],
    `Sign in to the ${input.businessName} dashboard`,
    [
      "Hi,",
      "",
      `You are invited to the BoloLine dashboard for ${input.businessName}.`,
      "Open this link to sign in. It works once, and only in this browser tab:",
      inviteUrl,
      "",
      "After that, sign in at any time from the Owner sign-in page.",
      "",
      "BoloLine",
    ].join("\n"),
  );
  return { ok: true, emailed, inviteUrl };
}
