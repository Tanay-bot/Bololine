import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState, Notice, PageSkeleton, PageTitle, btnPrimary } from "@/components/dashboard/ui";
import { Badge } from "@/components/ui/Badge";
import { requireAdmin } from "@/lib/auth/session";
import { BUSINESS_TYPES } from "@/lib/options";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Businesses" };

type BusinessRow = {
  id: string;
  name: string;
  type: string;
  status: string;
  plan: string;
  created_at: string;
  is_demo: boolean;
};

const STATUS_TONE: Record<string, "teal" | "amber" | "neutral"> = {
  live: "teal",
  setup: "amber",
  paused: "neutral",
};

function typeLabel(value: string): string {
  return BUSINESS_TYPES.find((t) => t.value === value)?.label ?? value;
}

function statusLabel(value: string): string {
  return value === "live" ? "Live" : value === "paused" ? "Paused" : "Setup";
}

export default function AdminBusinessesPage() {
  return (
    <Suspense fallback={<PageSkeleton label="businesses" />}>
      <BusinessesView />
    </Suspense>
  );
}

async function BusinessesView() {
  await requireAdmin();
  const db = await createSupabaseServerClient();
  if (!db) {
    return (
      <>
        <PageTitle title="Businesses" />
        <Notice tone="error">The admin area is not connected to the database yet.</Notice>
      </>
    );
  }

  const { data, error } = await db
    .from("businesses")
    .select("id, name, type, status, plan, created_at, is_demo")
    .order("created_at", { ascending: false });
  if (error) {
    console.error("[admin] businesses list failed", error.message);
    return (
      <>
        <PageTitle title="Businesses" />
        <Notice tone="error">Businesses could not be loaded right now. Refresh to try again.</Notice>
      </>
    );
  }

  const rows = (data ?? []) as unknown as BusinessRow[];
  const byId = new Map<string, { calls: number; requests: number }>();
  for (const b of rows) byId.set(b.id, { calls: 0, requests: 0 });
  const ids = rows.map((b) => b.id);
  if (ids.length > 0) {
    // Two plain lists tallied here, instead of two count queries per business.
    const [callsRes, requestsRes] = await Promise.all([
      db.from("calls").select("business_id").in("business_id", ids),
      db.from("requests").select("business_id").in("business_id", ids),
    ]);
    if (callsRes.error) console.error("[admin] call counts failed", callsRes.error.message);
    if (requestsRes.error) console.error("[admin] request counts failed", requestsRes.error.message);
    for (const row of (callsRes.data ?? []) as unknown as { business_id?: string }[]) {
      const entry = row.business_id ? byId.get(row.business_id) : undefined;
      if (entry) entry.calls += 1;
    }
    for (const row of (requestsRes.data ?? []) as unknown as { business_id?: string }[]) {
      const entry = row.business_id ? byId.get(row.business_id) : undefined;
      if (entry) entry.requests += 1;
    }
  }

  return (
    <>
      <PageTitle
        eyebrow="BoloLine team"
        title="Businesses"
        lede="Every business on BoloLine. Open one to edit its info, check the phone and voice agent, or invite its owner."
      >
        <Link href="/admin/businesses/new" className={btnPrimary}>
          Add business
        </Link>
      </PageTitle>

      {rows.length === 0 ? (
        <EmptyState title="No businesses yet">
          Create the first business with “Add business”. You can set its type, phone number and owner invite there.
        </EmptyState>
      ) : (
        <ul className="space-y-2.5">
          {rows.map((b) => {
            const c = byId.get(b.id) ?? { calls: 0, requests: 0 };
            return (
              <li key={b.id}>
                <Link
                  href={`/admin/businesses/${b.id}`}
                  className="block rounded-2xl border border-white/[0.07] bg-night-800 p-4 shadow-card transition-colors hover:border-white/15 hover:bg-night-700/70 focus-visible:border-glow-teal/50 sm:p-5"
                >
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                    <span className="text-base font-bold text-moon">{b.name}</span>
                    <Badge tone={STATUS_TONE[b.status] ?? "neutral"}>{statusLabel(b.status)}</Badge>
                    {b.is_demo && <Badge tone="neutral">Demo</Badge>}
                    <span className="ml-auto text-xs text-haze">{typeLabel(b.type)}</span>
                  </div>
                  <p className="mt-2 text-sm text-mist">
                    {c.calls} {c.calls === 1 ? "call" : "calls"} · {c.requests}{" "}
                    {c.requests === 1 ? "request" : "requests"} · {b.plan === "founding" ? "Founding" : "Standard"} plan
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
