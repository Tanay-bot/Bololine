"use server";

import { revalidatePath } from "next/cache";
import { templateFor } from "../agent/templates";
import { syncBusinessAgent } from "../agent/sync-business";
import { requestOrigin } from "../auth/origin";
import { getViewer } from "../auth/session";
import { normalizeEmail } from "../auth/validation";
import { supabaseAdmin } from "../supabase-admin";
import { toUsE164 } from "../waitlist-schema";
import { BUSINESS_TYPES, LANGUAGES } from "../options";
import { createSignInLink, inviteOwnerForBusiness } from "./invite";
import { isLeadStatus } from "./leads";
import type {
  CreateBusinessState,
  InviteOwnerState,
  LeadStatusState,
  OwnerPhoneState,
  SignInLinkState,
} from "../dashboard/action-types";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TYPE_VALUES = new Set<string>(BUSINESS_TYPES.map((t) => t.value));

async function requireAdminActor(): Promise<{ ok: true; admin: NonNullable<ReturnType<typeof supabaseAdmin>> } | { ok: false; message: string }> {
  const viewer = await getViewer();
  if (!viewer) return { ok: false, message: "Your session ended. Sign in again." };
  if (viewer.role !== "team_admin") return { ok: false, message: "Only the BoloLine team can do this." };
  const admin = supabaseAdmin();
  if (!admin) return { ok: false, message: "The database is not connected." };
  return { ok: true, admin };
}

// ---------------------------------------------------------------------------
// /admin/businesses/new
// ---------------------------------------------------------------------------

export async function createBusiness(
  _prev: CreateBusinessState,
  formData: FormData,
): Promise<CreateBusinessState> {
  const auth = await requireAdminActor();
  if (!auth.ok) return { status: "error", message: auth.message };
  const { admin } = auth;

  const name = String(formData.get("name") ?? "").trim();
  if (!name || name.length > 120) return { status: "error", message: "Add a business name (120 characters or fewer)." };
  const type = String(formData.get("type") ?? "");
  if (!TYPE_VALUES.has(type)) return { status: "error", message: "Choose a business type." };
  const address = String(formData.get("address") ?? "").trim();
  if (address.length > 300) return { status: "error", message: "Keep the address to 300 characters or fewer." };

  const phoneId = String(formData.get("phoneId") ?? "").trim();
  const newPhoneRaw = String(formData.get("newPhone") ?? "").trim();
  if (phoneId && newPhoneRaw) {
    return { status: "error", message: "Pick a free number or type a new one, not both." };
  }
  let newPhone: string | null = null;
  if (newPhoneRaw) {
    newPhone = toUsE164(newPhoneRaw);
    if (!newPhone) return { status: "error", message: "Enter a 10-digit US number, like (281) 555-0123." };
  }
  if (phoneId && !UUID_RE.test(phoneId)) return { status: "error", message: "Pick a valid free number." };

  const ownerEmail = String(formData.get("ownerEmail") ?? "").trim();
  const email = ownerEmail ? normalizeEmail(ownerEmail) : null;
  if (ownerEmail && !email) return { status: "error", message: "Enter a valid owner email address, or leave it blank." };

  // Check the phone before creating anything.
  if (phoneId) {
    const { data, error } = await admin
      .from("phone_numbers")
      .select("id, business_id")
      .eq("id", phoneId)
      .maybeSingle();
    if (error) return { status: "error", message: "Could not check the phone number." };
    const row = data as { business_id?: string | null } | null;
    if (!row || row.business_id) return { status: "error", message: "That phone number is already in use. Pick another." };
  }
  if (newPhone) {
    const { data, error } = await admin.from("phone_numbers").select("id").eq("e164_number", newPhone).maybeSingle();
    if (error) return { status: "error", message: "Could not check the phone number." };
    if (data) return { status: "error", message: "That phone number is already in the system." };
  }
  if (email) {
    const { data, error } = await admin.from("users").select("id").eq("email", email).maybeSingle();
    if (error) return { status: "error", message: "Could not check the owner email." };
    if (data) return { status: "error", message: "That email is already on the BoloLine team." };
  }

  // 1. Business + knowledge from the type template.
  const template = templateFor(type);
  const bizInsert = await admin
    .from("businesses")
    .insert({
      name,
      type,
      address: address || null,
      timezone: "America/Chicago",
      primary_language: "es",
      offered_languages: LANGUAGES.map((l) => l.code),
      plan: "founding",
      status: "setup",
      is_demo: false,
    })
    .select("id")
    .single();
  if (bizInsert.error) {
    console.error("[admin] business insert failed", bizInsert.error.message);
    return { status: "error", message: "The business could not be created. Try again." };
  }
  const businessId = (bizInsert.data as { id?: string } | null)?.id;
  if (!businessId) return { status: "error", message: "The business could not be created. Try again." };

  const knowledge = await admin.from("business_knowledge").insert({
    business_id: businessId,
    hours: {},
    faqs: template.defaultFaqs,
    notes: template.defaultNotes,
  });
  if (knowledge.error) {
    console.error("[admin] knowledge insert failed", knowledge.error.message);
    await admin.from("businesses").delete().eq("id", businessId);
    return { status: "error", message: "The business could not be created. Try again." };
  }

  // 2. Assign the phone number (existing free row or a manually bought one).
  let hasPhone = false;
  if (phoneId) {
    const upd = await admin
      .from("phone_numbers")
      .update({ business_id: businessId })
      .eq("id", phoneId)
      .is("business_id", null);
    if (upd.error) {
      console.error("[admin] phone assign failed", upd.error.message);
      await admin.from("businesses").delete().eq("id", businessId);
      return { status: "error", message: "The business could not be created. Try again." };
    }
    hasPhone = true;
  } else if (newPhone) {
    const ins = await admin.from("phone_numbers").insert({ business_id: businessId, e164_number: newPhone });
    if (ins.error) {
      console.error("[admin] phone insert failed", ins.error.message);
      await admin.from("businesses").delete().eq("id", businessId);
      return { status: "error", message: "That phone number could not be saved. Try again." };
    }
    hasPhone = true;
  }

  // 3. Create the voice agent (when a number is assigned).
  let syncNotice: string | null = null;
  if (hasPhone) {
    const sync = await syncBusinessAgent(businessId);
    if (!sync.ok) syncNotice = `Saved the business, but the voice agent was not created: ${sync.message}`;
  } else {
    syncNotice = "No phone number assigned yet. Assign one, then sync the voice agent from the business page.";
  }

  // 4. Invite the owner (optional). A failure does not undo the business.
  let inviteNotice: string | null = null;
  let inviteUrl: string | null = null;
  if (email) {
    const invite = await inviteOwnerForBusiness({
      businessId,
      email,
      businessName: name,
      origin: await requestOrigin(),
    });
    if (invite.ok) {
      inviteUrl = invite.inviteUrl;
      inviteNotice = invite.emailed
        ? `Invite email sent to ${email}.`
        : `Invite created for ${email}. Resend is not set up, so copy the link below and send it yourself.`;
    } else {
      inviteNotice = `The business was created, but the owner invite failed: ${invite.message}`;
    }
  }

  revalidatePath("/admin");
  return { status: "created", businessId, name, syncNotice, inviteNotice, inviteUrl };
}

// ---------------------------------------------------------------------------
// /admin/businesses/[id]: invite the owner
// ---------------------------------------------------------------------------

export async function inviteOwnerAction(
  _prev: InviteOwnerState,
  formData: FormData,
): Promise<InviteOwnerState> {
  const auth = await requireAdminActor();
  if (!auth.ok) return { status: "error", message: auth.message };
  const { admin } = auth;

  const businessId = String(formData.get("businessId") ?? "");
  if (!UUID_RE.test(businessId)) return { status: "error", message: "Unknown business." };
  const email = normalizeEmail(formData.get("email"));
  if (!email) return { status: "error", message: "Enter a valid email address." };

  const { data: biz, error } = await admin.from("businesses").select("name").eq("id", businessId).maybeSingle();
  if (error) return { status: "error", message: "Could not load the business." };
  const businessName = (biz as { name?: string } | null)?.name;
  if (!businessName) return { status: "error", message: "That business no longer exists." };

  const invite = await inviteOwnerForBusiness({
    businessId,
    email,
    businessName,
    origin: await requestOrigin(),
  });
  if (!invite.ok) return { status: "error", message: invite.message };

  revalidatePath(`/admin/businesses/${businessId}`);
  return {
    status: "sent",
    emailed: invite.emailed,
    inviteUrl: invite.inviteUrl,
    message: invite.emailed
      ? `Invite email sent to ${email}.`
      : `Invite created for ${email}. Resend is not set up, so copy the link below and send it yourself.`,
  };
}

// ---------------------------------------------------------------------------
// /admin/leads: status dropdown
// ---------------------------------------------------------------------------

export async function updateLeadStatus(
  _prev: LeadStatusState,
  formData: FormData,
): Promise<LeadStatusState> {
  const auth = await requireAdminActor();
  if (!auth.ok) return { status: "error", message: auth.message };
  const { admin } = auth;

  const id = String(formData.get("leadId") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!UUID_RE.test(id) || !isLeadStatus(status)) {
    return { status: "error", message: "That lead status is not valid." };
  }
  // waitlist_leads is server-only (no RLS policies), so this uses the service client.
  const { error } = await admin.from("waitlist_leads").update({ status }).eq("id", id);
  if (error) {
    console.error("[admin] lead status update failed", error.message);
    return { status: "error", message: "Could not save the lead status. Try again." };
  }
  revalidatePath("/admin/leads");
  return { status: "saved" };
}

// ---------------------------------------------------------------------------
// /admin/businesses/[id]: phone for owner alert texts
// ---------------------------------------------------------------------------

export async function setOwnerPhone(
  _prev: OwnerPhoneState,
  formData: FormData,
): Promise<OwnerPhoneState> {
  const auth = await requireAdminActor();
  if (!auth.ok) return { status: "error", message: auth.message };
  const { admin } = auth;

  const businessId = String(formData.get("businessId") ?? "");
  const ownerId = String(formData.get("ownerId") ?? "");
  if (!UUID_RE.test(businessId) || !UUID_RE.test(ownerId)) {
    return { status: "error", message: "Unknown owner." };
  }
  const phone = toUsE164(String(formData.get("phone") ?? "").trim());
  if (!phone) return { status: "error", message: "Enter a 10-digit US phone number, like (281) 555-0123." };

  // Only an owner profile of this business can get owner alerts.
  const { data: owner, error: ownerError } = await admin
    .from("users")
    .select("id")
    .eq("id", ownerId)
    .eq("business_id", businessId)
    .eq("role", "owner")
    .maybeSingle();
  if (ownerError) return { status: "error", message: "Could not check the owner. Try again." };
  if (!owner) return { status: "error", message: "That owner is not on this business." };

  const { error } = await admin.from("users").update({ phone }).eq("id", ownerId);
  if (error) {
    console.error("[admin] owner phone update failed", error.message);
    return { status: "error", message: "Could not save the phone number. Try again." };
  }
  revalidatePath(`/admin/businesses/${businessId}`);
  return { status: "saved", message: "Saved. Owner alert texts will go to this number." };
}

// ---------------------------------------------------------------------------
// /admin/businesses/[id]: fresh one-time sign-in link for an owner
// ---------------------------------------------------------------------------

export async function createSignInLinkAction(
  _prev: SignInLinkState,
  formData: FormData,
): Promise<SignInLinkState> {
  const auth = await requireAdminActor();
  if (!auth.ok) return { status: "error", message: auth.message };
  const { admin } = auth;

  const businessId = String(formData.get("businessId") ?? "");
  if (!UUID_RE.test(businessId)) return { status: "error", message: "Unknown business." };
  const email = normalizeEmail(formData.get("email"));
  if (!email) return { status: "error", message: "Enter a valid email address." };

  // Scope the button to owners of this business (not any team email).
  const { data: owner, error: ownerError } = await admin
    .from("users")
    .select("id")
    .eq("email", email)
    .eq("business_id", businessId)
    .eq("role", "owner")
    .maybeSingle();
  if (ownerError) return { status: "error", message: "Could not check the owner. Try again." };
  if (!owner) return { status: "error", message: "That email is not an owner of this business. Invite them first." };

  const link = await createSignInLink({ email, origin: await requestOrigin() });
  if (!link.ok) return { status: "error", message: link.message };
  return {
    status: "link",
    emailed: link.emailed,
    url: link.url,
    message: link.emailed
      ? `Sign-in link emailed to ${email}. It works once and expires in one hour.`
      : `Sign-in link created for ${email}. Resend is not set up, so copy the link and send it yourself.`,
  };
}
