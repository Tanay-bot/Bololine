import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { InviteOwnerForm } from "@/components/admin/InviteOwnerForm";
import { OwnerPhoneForm } from "@/components/admin/OwnerPhoneForm";
import { OwnerSignInLinkForm } from "@/components/admin/OwnerSignInLinkForm";
import { SyncAgentButton } from "@/components/admin/SyncAgentButton";
import { BusinessEditor } from "@/components/dashboard/BusinessEditor";
import { EmptyState, Notice, PageSkeleton, PageTitle, btnSecondary } from "@/components/dashboard/ui";
import { Badge } from "@/components/ui/Badge";
import { templateFor } from "@/lib/agent/templates";
import { requireAdmin } from "@/lib/auth/session";
import { formatCallTime, formatCaller } from "@/lib/dashboard/format";
import { BUSINESS_TYPES } from "@/lib/options";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Business" };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type BusinessRow = {
  id: string;
  name: string;
  type: string;
  address: string | null;
  timezone: string;
  primary_language: string;
  offered_languages: string[] | null;
  status: string;
  plan: string;
};

type PhoneRow = {
  id: string;
  e164_number: string;
  voice_agent_id: string | null;
  owner_forwarding_number: string | null;
  forwarding_tested_at: string | null;
};

type OwnerRow = { id: string; email: string | null; role: string; phone: string | null };

export default function AdminBusinessPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<PageSkeleton label="business" />}>
      <AdminBusinessView params={params} />
    </Suspense>
  );
}

function statusLabel(value: string): string {
  return value === "live" ? "Live" : value === "paused" ? "Paused" : "Setup";
}

async function AdminBusinessView({ params }: { params: Promise<{ id: string }> }) {
  const viewer = await requireAdmin();
  const { id } = await params;
  if (!UUID_RE.test(id)) notFound();

  const db = await createSupabaseServerClient();
  if (!db) return <Notice tone="error">The admin area is not connected to the database yet.</Notice>;

  const [bizResult, knowledgeResult, catalogResult, phoneResult, ownersResult] = await Promise.all([
    db
      .from("businesses")
      .select("id, name, type, address, timezone, primary_language, offered_languages, status, plan")
      .eq("id", id)
      .maybeSingle(),
    db.from("business_knowledge").select("hours, faqs, notes").eq("business_id", id).maybeSingle(),
    db
      .from("catalog_items")
      .select("name, description, price_cents, category, active")
      .eq("business_id", id)
      .order("category", { ascending: true })
      .order("name", { ascending: true }),
    db
      .from("phone_numbers")
      .select("id, e164_number, voice_agent_id, owner_forwarding_number, forwarding_tested_at")
      .eq("business_id", id)
      .order("e164_number", { ascending: true }),
    db.from("users").select("id, email, role, phone").eq("business_id", id).order("email", { ascending: true }),
  ]);

  if (bizResult.error) {
    console.error("[admin] business load failed", bizResult.error.message);
    return <Notice tone="error">This business could not be loaded right now. Refresh to try again.</Notice>;
  }
  const business = bizResult.data as unknown as BusinessRow | null;
  if (!business) notFound();

  const knowledge = (knowledgeResult.data ?? { hours: {}, faqs: [], notes: null }) as {
    hours: unknown;
    faqs: unknown;
    notes: string | null;
  };
  const items = (catalogResult.data ?? []) as unknown as {
    name: string;
    description: string | null;
    price_cents: number | null;
    category: string | null;
    active: boolean;
  }[];
  const phones = (phoneResult.data ?? []) as unknown as PhoneRow[];
  const owners = (ownersResult.data ?? []) as unknown as OwnerRow[];
  const template = templateFor(business.type);
  const typeLabel = BUSINESS_TYPES.find((t) => t.value === business.type)?.label ?? business.type;

  return (
    <>
      <div className="mb-5">
        <Link href="/admin" className={`${btnSecondary} min-h-10 px-3.5 text-sm`}>
          <span aria-hidden="true">←</span> All businesses
        </Link>
      </div>

      <PageTitle eyebrow={`${typeLabel} · ${business.plan === "founding" ? "Founding" : "Standard"} plan`} title={business.name}>
        <Badge tone={business.status === "live" ? "teal" : business.status === "setup" ? "amber" : "neutral"}>
          {statusLabel(business.status)}
        </Badge>
      </PageTitle>

      <div className="space-y-6">
        {/* Phone and voice */}
        <section className="rounded-card border border-white/[0.07] bg-night-800 p-5 shadow-card sm:p-6">
          <h2 className="text-lg font-bold text-moon sm:text-xl">Phone and voice</h2>
          {phones.length === 0 ? (
            <p className="mt-2 text-sm leading-relaxed text-mist">
              No phone number assigned yet. Assign one in the database (Twilio number, then add it to the pool), then
              sync the voice agent below.
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {phones.map((phone) => (
                <li key={phone.id} className="rounded-2xl border border-white/[0.07] bg-night-900/60 p-4">
                  <p className="text-base font-bold text-moon">{formatCaller(phone.e164_number)}</p>
                  <dl className="mt-2 grid gap-x-3 gap-y-1 text-sm sm:grid-cols-[10rem_minmax(0,1fr)]">
                    <dt className="text-haze">Voice agent ID</dt>
                    <dd className="break-all font-mono text-xs text-mist">{phone.voice_agent_id ?? "Not created yet"}</dd>
                    <dt className="text-haze">Owner forwarding number</dt>
                    <dd className="text-mist">
                      {phone.owner_forwarding_number ? formatCaller(phone.owner_forwarding_number) : "Not set by owner"}
                    </dd>
                    <dt className="text-haze">Forwarding test</dt>
                    <dd className="text-mist">
                      {phone.forwarding_tested_at
                        ? `Completed ${formatCallTime(phone.forwarding_tested_at, viewer.businessTimezone)}`
                        : "Not completed yet"}
                    </dd>
                  </dl>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-4">
            <p className="mb-3 text-sm leading-relaxed text-mist">
              Sync rebuilds the voice agent from the saved business info. Run it after you change a type template,
              change the ElevenLabs key, or if a save reported that the agent did not update.
            </p>
            <SyncAgentButton businessId={business.id} />
          </div>
        </section>

        {/* Owners */}
        <section className="rounded-card border border-white/[0.07] bg-night-800 p-5 shadow-card sm:p-6">
          <h2 className="text-lg font-bold text-moon sm:text-xl">Owners</h2>
          {owners.length === 0 ? (
            <div className="mt-3">
              <EmptyState title="No owners yet">
                Invite the owner below. They get a sign-in link and see only this business.
              </EmptyState>
            </div>
          ) : (
            <ul className="mt-3 space-y-2">
              {owners.map((owner) => (
                <li key={owner.id} className="rounded-2xl border border-white/[0.07] bg-night-900/60 px-4 py-3">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="text-sm font-semibold text-moon">{owner.email ?? "No email"}</span>
                    <Badge tone="neutral">{owner.role === "team_admin" ? "Team admin" : "Owner"}</Badge>
                  </div>
                  {owner.role === "owner" && (
                    <div className="mt-3">
                      <p className="mb-2 text-xs leading-relaxed text-haze">
                        Owner alert texts go to this phone. While texting is in test mode, the number must also be on
                        SMS_TEST_ALLOWLIST.
                      </p>
                      <OwnerPhoneForm
                        businessId={business.id}
                        ownerId={owner.id}
                        ownerLabel={owner.email ?? "owner"}
                        phone={owner.phone}
                      />
                      {owner.email && (
                        <OwnerSignInLinkForm
                          businessId={business.id}
                          email={owner.email}
                          ownerLabel={owner.email}
                        />
                      )}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
          <div className="mt-5 border-t border-white/[0.07] pt-5">
            <h3 className="mb-3 text-sm font-bold text-moon">
              {owners.length === 0 ? "Invite an owner" : "Invite another owner"}
            </h3>
            <InviteOwnerForm businessId={business.id} />
          </div>
        </section>

        {/* Business info (same editor as the owner, plus admin-only fields) */}
        <div>
          <h2 className="mb-3 text-lg font-bold text-moon sm:text-xl">Business info</h2>
          <BusinessEditor
            variant="admin"
            business={{
              id: business.id,
              name: business.name,
              type: business.type,
              address: business.address,
              timezone: business.timezone || "America/Chicago",
              primary_language: business.primary_language || "es",
              offered_languages: Array.isArray(business.offered_languages) ? business.offered_languages : [],
              status: business.status,
              plan: business.plan,
            }}
            knowledge={knowledge}
            items={items}
            template={{
              catalogTitle: template.catalogTitle,
              catalogCategories: template.catalogCategories,
              tool: template.tool,
            }}
          />
        </div>
      </div>
    </>
  );
}
