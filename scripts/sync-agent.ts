/**
 * Create or update the voice agent for a business, then save its agent id and
 * the label of the key that owns it on its phone_numbers row.
 *
 * Usage:
 *   npm run sync:agent
 *   npm run sync:agent -- --business-id <uuid>
 *   npm run sync:agent -- --phone +12815550100
 *
 * With no options it uses the demo business (businesses.is_demo = true, i.e.
 * Spice Garden). If the business has no phone_numbers row yet, pass --phone to
 * create one; the ElevenLabs agent can exist before the Twilio number is
 * imported into ElevenLabs.
 *
 * Needs SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, TOOL_WEBHOOK_SECRET,
 * ELEVENLABS_API_KEYS (or ELEVENLABS_API_KEY) and ELEVENLABS_WEBHOOK_SECRET.
 * This script never prints key material.
 *
 * Note: it must not import src/lib/supabase-admin.ts, which imports
 * "server-only" and throws when run outside Next.js.
 */

import { createClient } from "@supabase/supabase-js";
import {
  buildPrompt,
  type PromptBusiness,
  type PromptCatalogItem,
  type PromptKnowledge,
} from "../src/lib/agent/prompt";
import { LANGUAGES, type LanguageCode } from "../src/lib/options";
import { getVoice, type SyncAgentResult } from "../src/lib/voice";

const DEFAULT_TOOL_BASE_URL = "https://bololine.vercel.app";
const LANGUAGE_CODES = LANGUAGES.map((l) => l.code);
const BUSINESS_TYPES: PromptBusiness["type"][] = [
  "restaurant",
  "salon",
  "auto_shop",
  "tutoring",
  "other",
];

const USAGE = `Usage: npm run sync:agent -- [options]

Creates or updates the ElevenLabs agent for a business and saves its id and
owning key label on its phone_numbers row. Defaults to the demo business.

Options:
  --business-id <uuid>   Sync this business instead of the demo business
  --phone +1XXXXXXXXXX   Create the phone_numbers row when none exists yet
  -h, --help             Show this help`;

function loadEnvFile(): void {
  const proc = process as unknown as { loadEnvFile?: (path?: string) => void };
  try {
    proc.loadEnvFile?.(".env.local");
  } catch {
    // No .env.local: variables come from the environment (CI, shell, etc.).
  }
}

function normalizeSupabaseUrl(raw: string): string {
  const trimmed = raw.trim().replace(/^["']|["']$/g, "");
  try {
    const u = new URL(trimmed);
    if (u.hostname.endsWith(".supabase.co")) return u.origin;
  } catch {
    // Not a URL; fall through to the string cleanup.
  }
  return trimmed.replace(/\/+$/, "").replace(/\/rest\/v1$/, "");
}

type Args = { businessId?: string; phone?: string; help?: boolean };

function parseArgs(argv: string[]): Args {
  const out: Args = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") out.help = true;
    else if (arg === "--business-id") out.businessId = argv[++i];
    else if (arg.startsWith("--business-id=")) out.businessId = arg.slice("--business-id=".length);
    else if (arg === "--phone") out.phone = argv[++i];
    else if (arg.startsWith("--phone=")) out.phone = arg.slice("--phone=".length);
    else throw new Error(`Unknown option: ${arg}\n\n${USAGE}`);
  }
  return out;
}

function fail(message: string): never {
  console.error(`[sync-agent] ${message}`);
  process.exit(1);
}

type BusinessRow = {
  id: string;
  name: string;
  type: string;
  address: string | null;
  timezone: string | null;
  primary_language: string | null;
  offered_languages: string[] | null;
  is_demo: boolean | null;
};

type PhoneRow = {
  id: string;
  e164_number: string;
  voice_agent_id: string | null;
  voice_agent_key_label: string | null;
};

async function main(): Promise<void> {
  loadEnvFile();

  let args: Args;
  try {
    args = parseArgs(process.argv.slice(2));
  } catch (err) {
    return fail(err instanceof Error ? err.message : String(err));
  }
  if (args.help) {
    console.log(USAGE);
    return;
  }

  const rawUrl = process.env.SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!rawUrl || !serviceKey) {
    return fail(
      "SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set (in .env.local or the environment).",
    );
  }
  if (args.phone !== undefined && !/^\+1[0-9]{10}$/.test(args.phone)) {
    return fail(`--phone must be a US number in E.164 form, for example +12815550100 (got "${args.phone}").`);
  }

  const db = createClient(normalizeSupabaseUrl(rawUrl), serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // 1. The business: --business-id, or the first demo business.
  let query = db.from("businesses").select("*");
  query = args.businessId
    ? query.eq("id", args.businessId)
    : query.eq("is_demo", true).order("created_at", { ascending: true }).limit(1);
  const { data: businessData, error: businessError } = await query.maybeSingle();
  if (businessError) return fail(`Could not read the business: ${businessError.message}`);
  if (!businessData) {
    return fail(
      args.businessId
        ? `No business found with id ${args.businessId}.`
        : "No demo business found (businesses.is_demo = true). Run supabase/seed/spice_garden.sql first, or pass --business-id <uuid>.",
    );
  }
  const business = businessData as unknown as BusinessRow;

  // 2. Knowledge and catalog.
  const { data: knowledgeData, error: knowledgeError } = await db
    .from("business_knowledge")
    .select("hours, faqs, notes")
    .eq("business_id", business.id)
    .maybeSingle();
  if (knowledgeError) return fail(`Could not read business_knowledge: ${knowledgeError.message}`);

  const { data: catalogData, error: catalogError } = await db
    .from("catalog_items")
    .select("name, description, price_cents, category, active")
    .eq("business_id", business.id)
    .order("category", { ascending: true })
    .order("name", { ascending: true });
  if (catalogError) return fail(`Could not read catalog_items: ${catalogError.message}`);

  // 3. The phone row. It holds the agent id and the owning key label, and it
  //    must exist before we create an agent so reruns are idempotent.
  const { data: phoneData, error: phoneError } = await db
    .from("phone_numbers")
    .select("id, e164_number, voice_agent_id, voice_agent_key_label")
    .eq("business_id", business.id)
    .order("e164_number", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (phoneError) return fail(`Could not read phone_numbers: ${phoneError.message}`);

  let phone = phoneData as unknown as PhoneRow | null;
  if (!phone) {
    if (!args.phone) {
      return fail(
        `No phone_numbers row for ${business.name} yet. Run again with --phone +1XXXXXXXXXX to create one, or insert the row first.`,
      );
    }
    const { data: inserted, error: insertError } = await db
      .from("phone_numbers")
      .insert({ business_id: business.id, e164_number: args.phone })
      .select("id, e164_number, voice_agent_id, voice_agent_key_label")
      .single();
    if (insertError) return fail(`Could not create the phone_numbers row: ${insertError.message}`);
    phone = inserted as unknown as PhoneRow;
  }

  // 4. Prompt inputs.
  const offered = (Array.isArray(business.offered_languages) ? business.offered_languages : []).filter(
    (code): code is LanguageCode => (LANGUAGE_CODES as string[]).includes(code),
  );
  const languages: LanguageCode[] = offered.length > 0 ? offered : [...LANGUAGE_CODES];
  const primaryLanguage: LanguageCode = (LANGUAGE_CODES as string[]).includes(
    business.primary_language ?? "",
  )
    ? (business.primary_language as LanguageCode)
    : (languages.find((code) => code !== "en") ?? "en");
  if (!languages.includes(primaryLanguage)) languages.push(primaryLanguage);

  const promptBusiness: PromptBusiness = {
    name: business.name,
    type: (BUSINESS_TYPES as string[]).includes(business.type)
      ? (business.type as PromptBusiness["type"])
      : "other",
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

  // 5. ElevenLabs. Tool URLs must be the public site, not localhost.
  const toolBase = (process.env.TOOL_BASE_URL?.trim() || DEFAULT_TOOL_BASE_URL).replace(/\/+$/, "");
  const toolBaseUrl = `${toolBase}/api/tools`;

  let result: SyncAgentResult;
  try {
    result = await getVoice().syncAgent({
      businessId: business.id,
      name: business.name,
      systemPrompt,
      firstMessage,
      languages,
      primaryLanguage,
      toolBaseUrl,
      existingAgentId: phone.voice_agent_id ?? undefined,
      existingKeyLabel: phone.voice_agent_key_label ?? undefined,
    });
  } catch (err) {
    return fail(err instanceof Error ? err.message : String(err));
  }

  // 6. Save the agent id and the owning key label.
  const action = phone.voice_agent_id ? "updated" : "created";
  const { error: updateError } = await db
    .from("phone_numbers")
    .update({ voice_agent_id: result.agentId, voice_agent_key_label: result.keyLabel })
    .eq("id", phone.id);
  if (updateError) {
    return fail(
      `Agent ${action} (id ${result.agentId}, key ${result.keyLabel}) but saving it to phone_numbers failed: ${updateError.message}`,
    );
  }

  console.log(`[sync-agent] ${business.name}: agent ${action}.`);
  console.log(`  agent id:  ${result.agentId}`);
  console.log(`  key label: ${result.keyLabel}`);
  console.log(`  saved on phone_numbers row ${phone.e164_number}`);
}

main().catch((err) => {
  fail(err instanceof Error ? err.message : String(err));
});
