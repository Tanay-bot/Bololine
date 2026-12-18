"use server";

import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { recordEvent } from "./analytics";
import { emailTeam } from "./notify";
import { supabaseAdmin } from "./supabase-admin";
import { waitlistSchema, type WaitlistState, type WaitlistValues } from "./waitlist-schema";
import { BEST_TIMES, BUSINESS_TYPES, LANGUAGES } from "./options";

// Generous on purpose: a whole school or the competition venue can share one
// public IP address.
const RATE_LIMIT_PER_HOUR = 10;
const MIN_FILL_MS = 2500;

function str(formData: FormData, key: string): string {
  const v = formData.get(key);
  return typeof v === "string" ? v : "";
}

function ipHash(ip: string): string {
  const salt = process.env.IP_HASH_SALT || "bololine";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32);
}

export async function joinWaitlist(_prev: WaitlistState, formData: FormData): Promise<WaitlistState> {
  // Spam check 1: a hidden field people never see. Bots that fill it get a
  // normal-looking success so they don't learn to skip it.
  if (str(formData, "website")) {
    return { status: "success", ownerName: str(formData, "owner_name") || "there" };
  }
  const values: WaitlistValues = {
    business_name: str(formData, "business_name").slice(0, 200),
    business_type: str(formData, "business_type"),
    owner_name: str(formData, "owner_name").slice(0, 200),
    phone: str(formData, "phone").slice(0, 40),
    email: str(formData, "email").slice(0, 200),
    languages: formData.getAll("languages").filter((v): v is string => typeof v === "string"),
    best_time: str(formData, "best_time"),
    note: str(formData, "note").slice(0, 1000),
    wants_demo: formData.get("wants_demo") === "on",
  };

  const parsed = waitlistSchema.safeParse({ ...values, source: str(formData, "source") || "site" });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      fieldErrors[key] ??= issue.message;
    }
    return { status: "error", message: "Please fix the highlighted fields.", fieldErrors, values };
  }

  // Spam check 2: forms filled faster than a person can type. The browser
  // measures this itself (no clock comparison between phone and server).
  // Checked after validation so a person with a typo sees the real problem.
  const elapsedMs = Number(str(formData, "elapsed_ms"));
  if (elapsedMs > 0 && elapsedMs < MIN_FILL_MS) {
    return { status: "error", message: "That was quick! Please check your details and send again.", values };
  }

  const lead = parsed.data;

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
  const hashedIp = ipHash(ip);

  const db = supabaseAdmin();
  if (!db) {
    if (process.env.NODE_ENV === "production") {
      console.error("[waitlist] Supabase is not configured; lead NOT saved", lead.business_name);
      return { status: "error", message: "Sign-ups are not open yet. Please try again soon.", values };
    }
    console.info("[waitlist] Supabase not configured (dev). Would save:", lead);
    return { status: "success", ownerName: lead.owner_name };
  }

  // Spam check 3: rate limit per (hashed) IP address.
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { count, error: countError } = await db
    .from("waitlist_leads")
    .select("id", { count: "exact", head: true })
    .eq("ip_hash", hashedIp)
    .gte("created_at", since);
  if (countError) console.error("[waitlist] rate-limit check failed", countError.message);
  if ((count ?? 0) >= RATE_LIMIT_PER_HOUR) {
    return { status: "error", message: "We already have a few sign-ups from you. We'll be in touch soon!", values };
  }

  const { error } = await db.from("waitlist_leads").insert({ ...lead, ip_hash: hashedIp });
  if (error) {
    console.error("[waitlist] insert failed", error.message);
    return { status: "error", message: "Something went wrong saving your details. Please try again.", values };
  }

  const typeLabel = BUSINESS_TYPES.find((t) => t.value === lead.business_type)?.label ?? lead.business_type;
  const timeLabel = BEST_TIMES.find((t) => t.value === lead.best_time)?.label ?? "not given";
  const langs = lead.languages.map((c) => LANGUAGES.find((l) => l.code === c)?.name ?? c).join(", ") || "not given";
  await Promise.all([
    emailTeam(
      `New BoloLine ${lead.wants_demo ? "demo request" : "waitlist sign-up"}: ${lead.business_name}`,
      [
        `Business: ${lead.business_name} (${typeLabel})`,
        `Owner: ${lead.owner_name}`,
        `Phone: ${lead.phone}`,
        `Email: ${lead.email ?? "not given"}`,
        `Languages: ${langs}`,
        `Best time to visit: ${timeLabel}`,
        `Wants a demo: ${lead.wants_demo ? "yes" : "no"}`,
        `Note: ${lead.note ?? "none"}`,
        `Source: ${lead.source}`,
      ].join("\n"),
    ),
    recordEvent("waitlist_signup", lead.source),
  ]);

  return { status: "success", ownerName: lead.owner_name };
}
