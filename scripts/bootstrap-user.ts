/**
 * Add a person to the BoloLine team: make sure they have a Supabase auth
 * account and a profile row in public.users with a role (owner or team_admin).
 *
 * Usage:
 *   npm run bootstrap:user -- --email tanaychatwani@gmail.com --role team_admin
 *   npm run bootstrap:user -- --email owner@example.com --role owner --business "Spice Garden"
 *   npm run bootstrap:user -- --email owner@example.com --role owner --business "Spice Garden" --phone +12815550123
 *   npm run bootstrap:user -- --email owner@example.com --role owner --business-id <uuid>
 *
 * Options:
 *   --email <email>          Required. Lowercase email address.
 *   --role <role>            Required. "team_admin" (BoloLine team) or "owner".
 *   --business <name>        Owner only. Exact business name.
 *   --business-id <uuid>     Owner only. Business id (instead of --business).
 *   --phone +1XXXXXXXXXX     Owner only. Phone that gets owner alert texts
 *                            (saved in public.users.phone; safe to omit on reruns).
 *   --print-link             Also print a one-time sign-in link for this person.
 *   --origin <url>           Site origin for --print-link (default: TOOL_BASE_URL
 *                            or https://bololine.vercel.app).
 *
 * Safe to run again: an existing person gets their role and business updated.
 * Needs SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY. Never prints key material.
 *
 * Note: it must not import src/lib/supabase-admin.ts, which imports
 * "server-only" and throws when run outside Next.js.
 */

import { createClient } from "@supabase/supabase-js";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DEFAULT_ORIGIN = "https://bololine.vercel.app";

const USAGE = `Usage: npm run bootstrap:user -- --email <email> --role <team_admin|owner> [options]

Adds a Supabase auth user (if needed) and a public.users profile row.

Options:
  --email <email>        Required. Email address of the person.
  --role <role>          Required. "team_admin" or "owner".
  --business <name>      Owner only. Exact business name.
  --business-id <uuid>   Owner only. Business id (instead of --business).
  --phone +1XXXXXXXXXX   Owner only. Phone for owner alert texts.
  --print-link           Also print a one-time sign-in link.
  --origin <url>         Site origin for --print-link (default ${DEFAULT_ORIGIN}).
  -h, --help             Show this help`;

function loadEnvFile(): void {
  const proc = process as unknown as { loadEnvFile?: (path?: string) => void };
  try {
    proc.loadEnvFile?.(".env.local");
  } catch {
    // No .env.local: variables come from the environment.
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

type Args = {
  email?: string;
  role?: string;
  business?: string;
  businessId?: string;
  phone?: string;
  printLink?: boolean;
  origin?: string;
  help?: boolean;
};

function parseArgs(argv: string[]): Args {
  const out: Args = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const next = () => {
      const v = argv[++i];
      if (v === undefined) throw new Error(`Missing value for ${arg}\n\n${USAGE}`);
      return v;
    };
    if (arg === "--help" || arg === "-h") out.help = true;
    else if (arg === "--email") out.email = next();
    else if (arg.startsWith("--email=")) out.email = arg.slice("--email=".length);
    else if (arg === "--role") out.role = next();
    else if (arg.startsWith("--role=")) out.role = arg.slice("--role=".length);
    else if (arg === "--business") out.business = next();
    else if (arg.startsWith("--business=")) out.business = arg.slice("--business=".length);
    else if (arg === "--business-id") out.businessId = next();
    else if (arg.startsWith("--business-id=")) out.businessId = arg.slice("--business-id=".length);
    else if (arg === "--phone") out.phone = next();
    else if (arg.startsWith("--phone=")) out.phone = arg.slice("--phone=".length);
    else if (arg === "--print-link") out.printLink = true;
    else if (arg === "--origin") out.origin = next();
    else if (arg.startsWith("--origin=")) out.origin = arg.slice("--origin=".length);
    else throw new Error(`Unknown option: ${arg}\n\n${USAGE}`);
  }
  return out;
}

function fail(message: string): never {
  console.error(`[bootstrap-user] ${message}`);
  process.exit(1);
}

function normalizeEmail(raw: string | undefined): string | null {
  const value = (raw ?? "").trim().toLowerCase();
  return value.length <= 254 && EMAIL_RE.test(value) ? value : null;
}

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

  const email = normalizeEmail(args.email);
  if (!email) return fail("Pass a valid email with --email <email>.");
  const role = args.role;
  if (role !== "team_admin" && role !== "owner") {
    return fail('Pass --role team_admin (BoloLine team) or --role owner.');
  }

  // Owner alert phone (optional). Stored as US E.164.
  let ownerPhone: string | null = null;
  if (args.phone !== undefined) {
    if (role !== "owner") return fail("--phone is for --role owner (owner alert texts).");
    const digits = args.phone.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
    if (!/^[2-9]\d{2}[2-9]\d{6}$/.test(digits)) {
      return fail("--phone must be a 10-digit US number, like +12815550123.");
    }
    ownerPhone = `+1${digits}`;
  }

  const rawUrl = process.env.SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!rawUrl || !serviceKey) {
    return fail("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set (in .env.local or the environment).");
  }

  const db = createClient(normalizeSupabaseUrl(rawUrl), serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // 1. Business for an owner.
  let businessId: string | null = null;
  if (role === "owner") {
    if (args.businessId && args.business) {
      return fail("Pass --business-id or --business, not both.");
    }
    if (args.businessId) {
      if (!UUID_RE.test(args.businessId)) return fail("--business-id must be a UUID.");
      const { data, error } = await db.from("businesses").select("id, name").eq("id", args.businessId).maybeSingle();
      if (error) return fail(`Could not read the business: ${error.message}`);
      const row = data as { id?: string; name?: string } | null;
      if (!row?.id) return fail(`No business found with id ${args.businessId}.`);
      businessId = row.id;
    } else if (args.business) {
      const { data, error } = await db
        .from("businesses")
        .select("id, name")
        .eq("name", args.business.trim())
        .limit(2);
      if (error) return fail(`Could not read the business: ${error.message}`);
      const rows = (data ?? []) as { id: string; name: string }[];
      if (rows.length === 0) return fail(`No business named "${args.business}". Check the name, or use --business-id.`);
      if (rows.length > 1) return fail(`More than one business is named "${args.business}". Use --business-id.`);
      businessId = rows[0].id;
    } else {
      const { data } = await db.from("businesses").select("id, name").order("created_at", { ascending: true });
      const list = ((data ?? []) as { id: string; name: string }[]).map((b) => `  ${b.id}  ${b.name}`).join("\n");
      return fail(`An owner needs a business. Pass --business "<name>" or --business-id <uuid>.\n${list || "  (no businesses yet)"}`);
    }
  } else if (args.business || args.businessId) {
    return fail("A team_admin is not tied to one business. Leave out --business and --business-id.");
  }

  // 2. Auth user: create when new; otherwise find the existing account.
  let userId: string | null = null;
  let createdAuthUser = false;
  const created = await db.auth.admin.createUser({ email, email_confirm: true });
  if (!created.error && created.data.user) {
    userId = created.data.user.id;
    createdAuthUser = true;
  } else {
    const lookupError = created.error;
    // Already registered (or an invite already created the auth user): find the id.
    for (let page = 1; page <= 50 && !userId; page++) {
      const { data, error } = await db.auth.admin.listUsers({ page, perPage: 200 });
      if (error) return fail(`Could not list auth users: ${error.message}`);
      const users = data.users ?? [];
      const match = users.find((u) => (u.email ?? "").toLowerCase() === email);
      if (match) userId = match.id;
      if (users.length < 200) break;
    }
    if (!userId) {
      return fail(`Could not create or find the auth account: ${lookupError?.message ?? "unknown error"}`);
    }
  }
  if (!userId) return fail("Could not create or find the auth account.");

  // 3. Profile row (role decides what the dashboard lets this person see).
  const existing = await db.from("users").select("id, email, role, business_id, phone").eq("id", userId).maybeSingle();
  if (existing.error) return fail(`Could not read public.users: ${existing.error.message}`);
  const profile = existing.data as {
    id: string;
    email: string | null;
    role: string;
    business_id: string | null;
    phone: string | null;
  } | null;
  // A rerun without --phone keeps the phone already on file.
  const phone = ownerPhone ?? profile?.phone ?? null;

  const upsert = await db
    .from("users")
    .upsert({ id: userId, email, role, business_id: businessId, phone }, { onConflict: "id" });
  if (upsert.error) {
    return fail(
      upsert.error.code === "23505"
        ? "Another public.users row already uses this email."
        : `Could not save the profile: ${upsert.error.message}`,
    );
  }

  const action = profile ? "updated" : "added";
  console.log(`[bootstrap-user] ${email}: ${action} as ${role}${businessId ? ` for business ${businessId}` : ""}.`);
  console.log(`  auth user:  ${userId}${createdAuthUser ? " (new)" : " (existing)"}`);
  console.log(`  profile:    public.users ${profile ? "updated" : "inserted"}`);
  if (role === "owner") console.log(`  alert phone: ${phone ?? "not set (owner alert texts are skipped until a phone is added)"}`);

  // 4. Optional one-time sign-in link (same callback as the invite flow).
  if (args.printLink) {
    const origin = (args.origin?.trim() || process.env.TOOL_BASE_URL?.trim() || DEFAULT_ORIGIN).replace(/\/+$/, "");
    const next = role === "team_admin" ? "/admin" : "/dashboard";
    const link = await db.auth.admin.generateLink({
      type: "magiclink",
      email,
      options: { redirectTo: `${origin}/auth/callback?next=${next}` },
    });
    if (link.error) return fail(`Profile saved, but the sign-in link failed: ${link.error.message}`);
    const hashed = (link.data as unknown as { properties?: { hashed_token?: string } } | null)?.properties?.hashed_token;
    if (!hashed) return fail("Profile saved, but the sign-in link had no token.");
    const url = `${origin}/auth/callback?token_hash=${encodeURIComponent(hashed)}&type=magiclink&next=${encodeURIComponent(next)}`;
    console.log("  one-time sign-in link (works once, keep it private):");
    console.log(`  ${url}`);
  }
}

main().catch((err) => {
  fail(err instanceof Error ? err.message : String(err));
});
