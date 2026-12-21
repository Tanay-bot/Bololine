"use server";

import { revalidatePath } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";
import { syncBusinessAgent } from "../agent/sync-business";
import { getViewer, type Viewer } from "../auth/session";
import { parseAllowlist } from "../sms/send";
import { supabaseAdmin } from "../supabase-admin";
import { cleanToken } from "../text";
import { toUsE164 } from "../waitlist-schema";
import { parseBusinessFormData } from "./business-schema";
import { createSupabaseServerClient } from "../supabase/server";
import type {
  ForwardingState,
  ForwardingTestState,
  RequestActionState,
  SaveBusinessState,
  SyncRetryState,
} from "./action-types";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const REQUEST_STATUSES = new Set(["done", "confirmed", "declined"]);

type Actor = { viewer: Viewer; db: SupabaseClient };

async function actor(): Promise<{ ok: true; value: Actor } | { ok: false; message: string }> {
  const viewer = await getViewer();
  if (!viewer) return { ok: false, message: "Your session ended. Sign in again." };
  const db = await createSupabaseServerClient();
  if (!db) return { ok: false, message: "The database is not connected." };
  return { ok: true, value: { viewer, db } };
}

/** Owner actions use the owner's business. Admin actions pass businessId in the form. */
function targetBusiness(a: Actor, formData: FormData): { ok: true; businessId: string; admin: boolean } | { ok: false; message: string } {
  if (a.viewer.role === "team_admin") {
    const raw = String(formData.get("businessId") ?? "");
    if (!UUID_RE.test(raw)) return { ok: false, message: "Unknown business." };
    return { ok: true, businessId: raw, admin: true };
  }
  if (a.viewer.role === "owner" && a.viewer.businessId) {
    return { ok: true, businessId: a.viewer.businessId, admin: false };
  }
  return { ok: false, message: "Your account has no business." };
}

// ---------------------------------------------------------------------------
// Inbox: Done / Confirm / Decline
// ---------------------------------------------------------------------------

export async function setRequestStatus(
  _prev: RequestActionState,
  formData: FormData,
): Promise<RequestActionState> {
  const a = await actor();
  if (!a.ok) return { status: "error", message: a.message };
  const { viewer, db } = a.value;
  if (viewer.role !== "owner" || !viewer.businessId) {
    return { status: "error", message: "Only the business owner can update requests." };
  }

  const requestId = String(formData.get("requestId") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!UUID_RE.test(requestId) || !REQUEST_STATUSES.has(status)) {
    return { status: "error", message: "That action is not valid." };
  }

  const { data, error: readError } = await db
    .from("requests")
    .select("kind, status")
    .eq("id", requestId)
    .eq("business_id", viewer.businessId)
    .maybeSingle();
  if (readError) return { status: "error", message: "Could not load the request. Try again." };
  const row = data as { kind?: string; status?: string } | null;
  if (!row) return { status: "error", message: "That request no longer exists." };

  if (row.kind === "message" && status !== "done") {
    return { status: "error", message: "Messages can only be marked done." };
  }
  if ((row.kind === "booking" || row.kind === "order") && status !== "confirmed" && status !== "declined") {
    return { status: "error", message: "Bookings and orders can be confirmed or declined." };
  }
  if (row.status !== "new") {
    return { status: "error", message: "This request was already handled." };
  }

  // Row-level security also limits this update to the owner's own business.
  const { error: updateError } = await db
    .from("requests")
    .update({ status })
    .eq("id", requestId)
    .eq("business_id", viewer.businessId)
    .eq("status", "new");
  if (updateError) {
    console.error("[dashboard] request status update failed", updateError.message);
    return { status: "error", message: "Could not update the request. Try again." };
  }

  // Milestone 4 queues the caller text (confirm / decline) in their language here.
  revalidatePath("/dashboard/inbox");
  revalidatePath("/dashboard");
  return { status: "done" };
}

// ---------------------------------------------------------------------------
// Business info editor + voice agent sync
// ---------------------------------------------------------------------------

export async function saveBusinessInfo(
  _prev: SaveBusinessState,
  formData: FormData,
): Promise<SaveBusinessState> {
  const a = await actor();
  if (!a.ok) return { status: "error", message: a.message };
  const { db } = a.value;
  const target = targetBusiness(a.value, formData);
  if (!target.ok) return { status: "error", message: target.message };
  const { businessId, admin } = target;

  const parsed = parseBusinessFormData(formData, { admin });
  if (!parsed.ok) return { status: "error", message: parsed.message };
  const p = parsed.value;

  // 1. Business row. Owners can edit address and languages; admins also edit
  //    name, type, status and plan (row-level security enforces the same).
  const businessPatch: Record<string, unknown> = {
    address: p.address,
    offered_languages: p.offered_languages,
    primary_language: p.primary_language,
  };
  if (admin) {
    businessPatch.name = p.name;
    businessPatch.type = p.type;
    businessPatch.status = p.status;
    businessPatch.plan = p.plan;
  }
  const bizUpdate = await db.from("businesses").update(businessPatch).eq("id", businessId);
  if (bizUpdate.error) {
    console.error("[dashboard] business update failed", bizUpdate.error.message);
    return { status: "error", message: "Your changes were not saved. Try again." };
  }

  // 2. Knowledge: hours, FAQs and notes (one row per business).
  const knowledge = await db.from("business_knowledge").upsert(
    {
      business_id: businessId,
      hours: p.hours,
      faqs: p.faqs,
      notes: p.notes,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "business_id" },
  );
  if (knowledge.error) {
    console.error("[dashboard] knowledge save failed", knowledge.error.message);
    return { status: "error", message: "Your changes were not saved. Try again." };
  }

  // 3. Catalog: replace the business's items with the edited list.
  const del = await db.from("catalog_items").delete().eq("business_id", businessId);
  if (del.error) {
    console.error("[dashboard] catalog clear failed", del.error.message);
    return { status: "error", message: "Your changes were not saved. Try again." };
  }
  if (p.items.length > 0) {
    const ins = await db
      .from("catalog_items")
      .insert(p.items.map((item) => ({ business_id: businessId, ...item })));
    if (ins.error) {
      console.error("[dashboard] catalog insert failed", ins.error.message);
      return { status: "error", message: "Your changes were not saved. Try again." };
    }
  }

  revalidatePath("/dashboard", "layout");
  revalidatePath("/admin", "layout");

  // 4. Rebuild the voice agent so the next call uses the new facts. The DB
  //    change is kept even when this fails; the owner can retry.
  const sync = await syncBusinessAgent(businessId);
  if (sync.ok) {
    return { status: "saved", synced: true, message: "Saved. BoloLine will use this on the next call." };
  }
  if (sync.reason === "no_phone_number") {
    return {
      status: "saved",
      synced: false,
      retryable: false,
      message: "Saved. No BoloLine number is assigned yet, so there is no voice agent to update.",
    };
  }
  return {
    status: "saved",
    synced: false,
    retryable: true,
    message: `Saved, but the voice agent did not update: ${sync.message}`,
  };
}

export async function retryAgentSync(
  _prev: SyncRetryState,
  formData: FormData,
): Promise<SyncRetryState> {
  const a = await actor();
  if (!a.ok) return { status: "error", message: a.message };
  const target = targetBusiness(a.value, formData);
  if (!target.ok) return { status: "error", message: target.message };

  const sync = await syncBusinessAgent(target.businessId);
  if (sync.ok) {
    revalidatePath(`/admin/businesses/${target.businessId}`);
    revalidatePath("/dashboard/business");
    return { status: "ok", message: "Voice agent updated. BoloLine will use your changes on the next call." };
  }
  return { status: "error", message: sync.message };
}

// ---------------------------------------------------------------------------
// Setup: owner's current number + Test forwarding button
// ---------------------------------------------------------------------------

export async function saveForwardingNumber(
  _prev: ForwardingState,
  formData: FormData,
): Promise<ForwardingState> {
  const a = await actor();
  if (!a.ok) return { status: "error", message: a.message };
  const { viewer } = a.value;
  if (viewer.role !== "owner" || !viewer.businessId) {
    return { status: "error", message: "Only the business owner can do this." };
  }

  const raw = String(formData.get("forwardingNumber") ?? "").trim();
  let e164: string | null = null;
  if (raw) {
    e164 = toUsE164(raw);
    if (!e164) return { status: "error", message: "Enter a 10-digit US phone number, like (281) 555-0123." };
  }

  // Owners can read, but not write, phone_numbers (row-level security), so
  // this one field is saved with the server client after checking the owner.
  const admin = supabaseAdmin();
  if (!admin) return { status: "error", message: "The database is not connected." };
  const { data, error } = await admin
    .from("phone_numbers")
    .select("id")
    .eq("business_id", viewer.businessId)
    .limit(1)
    .maybeSingle();
  if (error) return { status: "error", message: "Could not load the BoloLine number." };
  const row = data as { id?: string } | null;
  if (!row?.id) return { status: "error", message: "No BoloLine number is assigned yet." };

  const update = await admin
    .from("phone_numbers")
    .update({ owner_forwarding_number: e164 })
    .eq("id", row.id)
    .eq("business_id", viewer.businessId);
  if (update.error) {
    console.error("[dashboard] forwarding number save failed", update.error.message);
    return { status: "error", message: "Could not save your number. Try again." };
  }
  revalidatePath("/dashboard/setup");
  return {
    status: "saved",
    message: e164 ? "Saved. The forwarding test will call this number." : "Cleared your number.",
  };
}

export async function placeForwardingTest(
  _prev: ForwardingTestState,
  formData: FormData,
): Promise<ForwardingTestState> {
  const a = await actor();
  if (!a.ok) return { status: "error", message: a.message };
  const { viewer } = a.value;
  if (viewer.role !== "owner" || !viewer.businessId) {
    return { status: "error", message: "Only the business owner can do this." };
  }

  const admin = supabaseAdmin();
  if (!admin) return { status: "error", message: "The database is not connected." };
  const { data, error } = await admin
    .from("phone_numbers")
    .select("e164_number, owner_forwarding_number")
    .eq("business_id", viewer.businessId)
    .limit(1)
    .maybeSingle();
  if (error) return { status: "error", message: "Could not load the BoloLine number." };
  const phone = data as { e164_number?: string; owner_forwarding_number?: string | null } | null;
  if (!phone?.e164_number) return { status: "error", message: "No BoloLine number is assigned yet." };

  const submitted = String(formData.get("forwardingNumber") ?? "").trim();
  const targetRaw = submitted || phone.owner_forwarding_number || "";
  const target = toUsE164(targetRaw);
  if (!target) return { status: "error", message: "Save your current business number first." };

  const sid = cleanToken(process.env.TWILIO_ACCOUNT_SID);
  const token = cleanToken(process.env.TWILIO_AUTH_TOKEN);
  if (!sid || !token) {
    return { status: "error", message: "Test calls are off until the BoloLine phone number is connected to Twilio." };
  }

  // Placing a call costs money and rings a person: until the human approves
  // live calls, only numbers on SMS_TEST_ALLOWLIST may be dialed.
  const live = (process.env.SMS_LIVE ?? "").trim().toLowerCase() === "true";
  const allowlist = parseAllowlist(process.env.SMS_TEST_ALLOWLIST);
  if (!live && !allowlist.has(target)) {
    return {
      status: "error",
      message:
        "For safety, the test can call only team phones on the allowlist right now. Add your number to SMS_TEST_ALLOWLIST (or ask the BoloLine team).",
    };
  }

  if (target !== phone.owner_forwarding_number) {
    await admin
      .from("phone_numbers")
      .update({ owner_forwarding_number: target })
      .eq("business_id", viewer.businessId);
    if (submitted) revalidatePath("/dashboard/setup");
  }

  const twiml =
    "<Response><Say voice=\"alice\">This is BoloLine. This is a call forwarding test. Let this call ring without answering. If forwarding works, BoloLine will answer. Thank you.</Say></Response>";

  try {
    const res = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Calls.json`,
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${Buffer.from(`${sid}:${token}`, "utf8").toString("base64")}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          From: phone.e164_number,
          To: target,
          Twiml: twiml,
          TimeLimit: "45",
        }).toString(),
        signal: AbortSignal.timeout(8000),
      },
    );
    const payload = (await res.json().catch(() => ({}))) as { message?: string; code?: number };
    if (!res.ok) {
      console.error("[forwarding] Twilio call failed", res.status, payload.code ?? "no code");
      return {
        status: "error",
        message: `Twilio could not place the test call (${payload.message ?? `HTTP ${res.status}`}).`,
      };
    }
    revalidatePath("/dashboard/setup");
    return {
      status: "placed",
      message:
        "Test call placed. Let it ring without answering. If forwarding works, BoloLine will answer the call, and this page will mark the test as done.",
    };
  } catch (err) {
    console.error("[forwarding] Twilio call error", err instanceof Error ? err.message : String(err));
    return { status: "error", message: "Could not place the test call. Try again." };
  }
}
