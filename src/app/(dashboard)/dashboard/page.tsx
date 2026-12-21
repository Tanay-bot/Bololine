import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Badge } from "@/components/ui/Badge";
import { LanguageChip } from "@/components/ui/LanguageChip";
import { requireOwner } from "@/lib/auth/session";
import {
  asLanguage,
  formatCallTime,
  formatCaller,
  formatDuration,
  outcomeLabel,
  outcomeTone,
} from "@/lib/dashboard/format";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { EmptyState, Notice, PageSkeleton, PageTitle, btnSecondary } from "@/components/dashboard/ui";

export const metadata: Metadata = { title: "Calls" };

const PAGE_SIZE = 25;

type Search = Promise<{ page?: string | string[] }>;

type CallRow = {
  id: string;
  caller_number: string | null;
  started_at: string | null;
  duration_seconds: number | null;
  language: string | null;
  outcome: string;
  summary_en: string | null;
  created_at: string;
};

export default function CallsPage({ searchParams }: { searchParams: Search }) {
  return (
    <Suspense fallback={<PageSkeleton label="calls" />}>
      <CallsView searchParams={searchParams} />
    </Suspense>
  );
}

async function CallsView({ searchParams }: { searchParams: Search }) {
  const viewer = await requireOwner();
  const sp = await searchParams;
  const raw = Array.isArray(sp.page) ? sp.page[0] : sp.page;
  const parsed = Number.parseInt(raw ?? "1", 10);
  const page = Number.isFinite(parsed) && parsed > 1 ? Math.min(parsed, 10000) : 1;

  const db = await createSupabaseServerClient();
  if (!db) {
    return (
      <>
        <PageTitle title="Calls" />
        <Notice tone="error">The dashboard is not connected to the database yet.</Notice>
      </>
    );
  }

  const from = (page - 1) * PAGE_SIZE;
  const { data, count, error } = await db
    .from("calls")
    .select("id, caller_number, started_at, duration_seconds, language, outcome, summary_en, created_at", {
      count: "exact",
    })
    .eq("business_id", viewer.businessId)
    .order("started_at", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false })
    .range(from, from + PAGE_SIZE - 1);

  if (error) {
    console.error("[dashboard] calls list failed", error.message);
    return (
      <>
        <PageTitle title="Calls" />
        <Notice tone="error">Calls could not be loaded right now. Refresh the page to try again.</Notice>
      </>
    );
  }

  const rows = (data ?? []) as unknown as CallRow[];
  const total = typeof count === "number" ? count : rows.length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <>
      <PageTitle
        eyebrow={viewer.businessName ?? "Owner dashboard"}
        title="Calls"
        lede="Every call BoloLine answered for you, newest first. Tap a call to read the transcript."
      />

      {rows.length === 0 ? (
        <EmptyState title={total > 0 ? "No calls on this page" : "No calls yet"}>
          {total > 0
            ? "Go back to the first page to see your calls."
            : "When someone calls your BoloLine number, the call, its English summary and the transcript appear here within about 30 seconds of hang-up."}
        </EmptyState>
      ) : (
        <ul className="space-y-2.5">
          {rows.map((call) => {
            const lang = asLanguage(call.language);
            const when = formatCallTime(call.started_at ?? call.created_at, viewer.businessTimezone);
            return (
              <li key={call.id}>
                <Link
                  href={`/dashboard/calls/${call.id}`}
                  className="block rounded-2xl border border-white/[0.07] bg-night-800 p-4 shadow-card transition-colors hover:border-white/15 hover:bg-night-700/70 focus-visible:border-glow-teal/50 sm:p-5"
                >
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                    <span className="text-[15px] font-bold text-moon">{formatCaller(call.caller_number)}</span>
                    <span className="text-xs text-haze">{when}</span>
                    <span className="ml-auto flex flex-wrap items-center gap-2">
                      {lang && <LanguageChip code={lang} variant="dot" />}
                      <span className="text-xs font-medium tabular-nums text-mist">
                        {formatDuration(call.duration_seconds)}
                      </span>
                      <Badge tone={outcomeTone(call.outcome)}>{outcomeLabel(call.outcome)}</Badge>
                    </span>
                  </div>
                  <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-mist">
                    {call.summary_en?.trim() || "No summary was saved for this call."}
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {total > 0 && (
        <nav aria-label="Call pages" className="mt-6 flex flex-wrap items-center justify-between gap-3">
          {page > 1 ? (
            <Link href={`/dashboard?page=${page - 1}`} className={btnSecondary}>
              <span aria-hidden="true">←</span> Newer
            </Link>
          ) : (
            <span />
          )}
          <p className="text-sm text-haze">
            {totalPages > 1 ? `Page ${page} of ${totalPages} · ` : ""}
            {total} {total === 1 ? "call" : "calls"}
          </p>
          {page < totalPages ? (
            <Link href={`/dashboard?page=${page + 1}`} className={btnSecondary}>
              Older <span aria-hidden="true">→</span>
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </>
  );
}
