import type { Metadata } from "next";
import { Suspense } from "react";
import { LeadStatusForm } from "@/components/admin/LeadStatusForm";
import { EmptyState, Notice, PageSkeleton, PageTitle } from "@/components/dashboard/ui";
import { LanguageChip } from "@/components/ui/LanguageChip";
import { leadStatusLabel } from "@/lib/admin/leads";
import { requireAdmin } from "@/lib/auth/session";
import { asLanguage, formatCallTime, formatCaller } from "@/lib/dashboard/format";
import { BEST_TIMES, BUSINESS_TYPES } from "@/lib/options";
import { supabaseAdmin } from "@/lib/supabase-admin";

export const metadata: Metadata = { title: "Leads" };

const LEAD_LIMIT = 200;

type LeadRow = {
  id: string;
  business_name: string;
  business_type: string;
  owner_name: string;
  phone: string;
  email: string | null;
  languages: string[] | null;
  best_time: string | null;
  note: string | null;
  wants_demo: boolean;
  source: string;
  status: string;
  created_at: string;
};

export default function AdminLeadsPage() {
  return (
    <Suspense fallback={<PageSkeleton label="leads" />}>
      <LeadsView />
    </Suspense>
  );
}

async function LeadsView() {
  const viewer = await requireAdmin();
  const admin = supabaseAdmin();
  if (!admin) {
    return (
      <>
        <PageTitle title="Leads" />
        <Notice tone="error">The admin area is not connected to the database yet.</Notice>
      </>
    );
  }

  // waitlist_leads has row-level security with no policies, so only the
  // server-side service client can read it. requireAdmin checked the role.
  const { data, error } = await admin
    .from("waitlist_leads")
    .select("id, business_name, business_type, owner_name, phone, email, languages, best_time, note, wants_demo, source, status, created_at")
    .order("created_at", { ascending: false })
    .limit(LEAD_LIMIT);
  if (error) {
    console.error("[admin] leads load failed", error.message);
    return (
      <>
        <PageTitle title="Leads" />
        <Notice tone="error">Leads could not be loaded right now. Refresh to try again.</Notice>
      </>
    );
  }

  const rows = (data ?? []) as unknown as LeadRow[];

  return (
    <>
      <PageTitle
        eyebrow="BoloLine team"
        title="Leads"
        lede="Waitlist and demo requests from the website, newest first. Change a status and press Save; it saves right away."
      />

      {rows.length === 0 ? (
        <EmptyState title="No leads yet">
          Requests from the “Get started” form on the website show up here.
        </EmptyState>
      ) : (
        <>
          {rows.length >= LEAD_LIMIT && (
            <div className="mb-4">
              <Notice tone="info">Showing the newest {LEAD_LIMIT} leads.</Notice>
            </div>
          )}
          <ul className="space-y-3">
            {rows.map((lead) => {
              const typeLabel = BUSINESS_TYPES.find((t) => t.value === lead.business_type)?.label ?? lead.business_type;
              const bestTime = BEST_TIMES.find((t) => t.value === lead.best_time)?.label ?? null;
              const languages = (lead.languages ?? []).map((code) => asLanguage(code)).filter((code) => code !== null);
              return (
                <li
                  key={lead.id}
                  className="rounded-2xl border border-white/[0.07] bg-night-800 p-4 shadow-card sm:p-5"
                >
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                    <h2 className="text-base font-bold text-moon">{lead.business_name}</h2>
                    <span className="text-xs text-haze">
                      {leadStatusLabel(lead.status)} · {formatCallTime(lead.created_at, viewer.businessTimezone)}
                    </span>
                    {lead.wants_demo && (
                      <span className="rounded-chip border border-glow-amber/35 bg-glow-amber/10 px-2.5 py-1 text-xs font-semibold text-glow-amber-soft">
                        Wants a demo
                      </span>
                    )}
                    <span className="ml-auto">
                      <LeadStatusForm leadId={lead.id} status={lead.status} />
                    </span>
                  </div>

                  <dl className="mt-3 grid gap-x-3 gap-y-1 text-sm sm:grid-cols-[7.5rem_minmax(0,1fr)]">
                    <dt className="text-haze">Owner</dt>
                    <dd className="text-mist">
                      {lead.owner_name} · <span className="text-haze">{typeLabel}</span>
                    </dd>
                    <dt className="text-haze">Phone</dt>
                    <dd>
                      <a href={`tel:${lead.phone}`} className="link-glow font-semibold">
                        {formatCaller(lead.phone)}
                      </a>
                    </dd>
                    <dt className="text-haze">Email</dt>
                    <dd className="break-all">
                      {lead.email ? (
                        <a href={`mailto:${lead.email}`} className="link-glow">
                          {lead.email}
                        </a>
                      ) : (
                        <span className="text-haze">None</span>
                      )}
                    </dd>
                    {bestTime && (
                      <>
                        <dt className="text-haze">Best time to call</dt>
                        <dd className="text-mist">{bestTime}</dd>
                      </>
                    )}
                    {languages.length > 0 && (
                      <>
                        <dt className="text-haze">Languages</dt>
                        <dd className="flex flex-wrap gap-1.5">
                          {languages.map((code) => (
                            <LanguageChip key={code} code={code} variant="dot" />
                          ))}
                        </dd>
                      </>
                    )}
                    {lead.note && (
                      <>
                        <dt className="text-haze">Note</dt>
                        <dd className="whitespace-pre-line text-mist">{lead.note}</dd>
                      </>
                    )}
                    <dt className="text-haze">Source</dt>
                    <dd className="text-haze">{lead.source}</dd>
                  </dl>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </>
  );
}
