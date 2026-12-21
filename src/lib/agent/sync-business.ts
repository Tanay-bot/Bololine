import "server-only";
import { LANGUAGES, type LanguageCode } from "../options";
import { supabaseAdmin } from "../supabase-admin";
import { getVoice } from "../voice";
import { VoiceApiError, VoiceConfigError } from "../voice/types";
import {
  buildPrompt,
  type BusinessType,
  type PromptBusiness,
  type PromptCatalogItem,
  type PromptKnowledge,
} from "./prompt";

// Rebuild the voice agent for one business from the database (the same steps
// as scripts/sync-agent.ts). Called by the dashboard and admin editors after
// they save business info, so the next call uses the new facts. Never lets a
// key or secret reach the message shown in the UI.

const DEFAULT_TOOL_BASE_URL = "https://bololine.vercel.app";
const LANGUAGE_CODES = LANGUAGES.map((l) => l.code);
const BUSINESS_TYPES: BusinessType[] = ["restaurant", "salon", "auto_shop", "tutoring", "other"];

export type SyncOutcome =
  | { ok: true; agentId: string; keyLabel: string; created: boolean }
  | { ok: false; reason: "not_configured" | "no_phone_number" | "error"; message: string };

export async function syncBusinessAgent(businessId: string): Promise<SyncOutcome> {
  const db = supabaseAdmin();
  if (!db) {
    return { ok: false, reason: "not_configured", message: "The database is not connected." };
  }

  const { data: businessData, error: businessError } = await db
    .from("businesses")
    .select("*")
    .eq("id", businessId)
    .maybeSingle();
  if (businessError) return { ok: false, reason: "error", message: `Could not read the business: ${businessError.message}` };
  if (!businessData) return { ok: false, reason: "error", message: "Business not found." };

  const business = businessData as unknown as {
    id: string;
    name: string;
    type: string;
    address: string | null;
    timezone: string | null;
    primary_language: string | null;
    offered_languages: string[] | null;
    is_demo: boolean | null;
  };

  const { data: knowledgeData, error: knowledgeError } = await db
    .from("business_knowledge")
    .select("hours, faqs, notes")
    .eq("business_id", businessId)
    .maybeSingle();
  if (knowledgeError) return { ok: false, reason: "error", message: `Could not read knowledge: ${knowledgeError.message}` };

  const { data: catalogData, error: catalogError } = await db
    .from("catalog_items")
    .select("name, description, price_cents, category, active")
    .eq("business_id", businessId)
    .order("category", { ascending: true })
    .order("name", { ascending: true });
  if (catalogError) return { ok: false, reason: "error", message: `Could not read catalog: ${catalogError.message}` };

  const { data: phoneData, error: phoneError } = await db
    .from("phone_numbers")
    .select("id, e164_number, voice_agent_id, voice_agent_key_label")
    .eq("business_id", businessId)
    .limit(1)
    .maybeSingle();
  if (phoneError) return { ok: false, reason: "error", message: `Could not read phone_numbers: ${phoneError.message}` };
  const phone = phoneData as unknown as {
    id: string;
    e164_number: string;
    voice_agent_id: string | null;
    voice_agent_key_label: string | null;
  } | null;
  if (!phone) {
    return {
      ok: false,
      reason: "no_phone_number",
      message: "Saved. No BoloLine number is assigned yet, so there is no voice agent to update.",
    };
  }

  const offered = (Array.isArray(business.offered_languages) ? business.offered_languages : []).filter(
    (code): code is LanguageCode => (LANGUAGE_CODES as string[]).includes(code),
  );
  const languages: LanguageCode[] = offered.length > 0 ? offered : [...LANGUAGE_CODES];
  const primaryLanguage: LanguageCode = (LANGUAGE_CODES as string[]).includes(business.primary_language ?? "")
    ? (business.primary_language as LanguageCode)
    : (languages.find((code) => code !== "en") ?? "en");
  if (!languages.includes(primaryLanguage)) languages.push(primaryLanguage);

  const promptBusiness: PromptBusiness = {
    name: business.name,
    type: (BUSINESS_TYPES as string[]).includes(business.type) ? (business.type as BusinessType) : "other",
    address: business.address,
    timezone: business.timezone || "America/Chicago",
    primary_language: primaryLanguage,
    offered_languages: languages,
    is_demo: business.is_demo === true,
  };
  const knowledge: PromptKnowledge = {
    hours: knowledgeData?.hours ?? {},
    faqs: knowledgeData?.faqs ?? [],
    notes: (knowledgeData?.notes as string | null | undefined) ?? null,
  };
  const catalogItems = (catalogData ?? []) as unknown as PromptCatalogItem[];
  const { systemPrompt, firstMessage } = buildPrompt(promptBusiness, knowledge, catalogItems);

  const toolBase = (process.env.TOOL_BASE_URL?.trim() || DEFAULT_TOOL_BASE_URL).replace(/\/+$/, "");

  try {
    const result = await getVoice().syncAgent({
      businessId: business.id,
      name: business.name,
      systemPrompt,
      firstMessage,
      languages,
      primaryLanguage,
      toolBaseUrl: `${toolBase}/api/tools`,
      existingAgentId: phone.voice_agent_id ?? undefined,
      existingKeyLabel: phone.voice_agent_key_label ?? undefined,
    });
    const { error: updateError } = await db
      .from("phone_numbers")
      .update({ voice_agent_id: result.agentId, voice_agent_key_label: result.keyLabel })
      .eq("id", phone.id);
    if (updateError) {
      return {
        ok: false,
        reason: "error",
        message: `The voice agent updated, but saving its id failed: ${updateError.message}`,
      };
    }
    return { ok: true, agentId: result.agentId, keyLabel: result.keyLabel, created: !phone.voice_agent_id };
  } catch (err) {
    if (err instanceof VoiceConfigError) {
      return { ok: false, reason: "not_configured", message: "The voice service is not connected yet." };
    }
    if (err instanceof VoiceApiError) {
      return { ok: false, reason: "error", message: err.message };
    }
    return {
      ok: false,
      reason: "error",
      message: err instanceof Error ? err.message : "The voice agent could not be updated.",
    };
  }
}
