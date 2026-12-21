import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { RequestCard } from "@/components/dashboard/RequestCard";
import { PageSkeleton, Panel, Notice, btnSecondary } from "@/components/dashboard/ui";
import { Badge } from "@/components/ui/Badge";
import { LanguageChip } from "@/components/ui/LanguageChip";
import { TranscriptBubble } from "@/components/ui/TranscriptBubble";
import { requireOwner } from "@/lib/auth/session";
import {
  asLanguage,
  formatCallDateLong,
  formatCaller,
  formatDuration,
  outcomeLabel,
  outcomeTone,
} from "@/lib/dashboard/format";
import { plainDetails, type RequestLike } from "@/lib/dashboard/requests";
import { normalizeTranscript } from "@/lib/dashboard/transcript";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Call" };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type CallRow = {
  id: string;
  caller_number: string | null;
  started_at: string | null;
  duration_seconds: number | null;
  language: string | null;
  outcome: string;
  summary_en: string | null;
  transcript: unknown;
  created_at: string;
};

export default function CallPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<PageSkeleton label="call" />}>
      <CallView params={params} />
    </Suspense>
  );
}

async function CallView({ params }: { params: Promise<{ id: string }> }) {
  const viewer = await requireOwner();
  const { id } = await params;
  if (!UUID_RE.test(id)) notFound();

  const db = await createSupabaseServerClient();
  if (!db) return <Notice tone="error">The dashboard is not connected to the database yet.</Notice>;

  const { data, error } = await db
    .from("calls")
    .select("id, caller_number, started_at, duration_seconds, language, outcome, summary_en, transcript, created_at")
    .eq("id", id)
    .eq("business_id", viewer.businessId)
    .maybeSingle();
  if (error) {
    console.error("[dashboard] call load failed", error.message);
    return <Notice tone="error">This call could not be loaded right now. Refresh to try again.</Notice>;
  }
  const call = data as unknown as CallRow | null;
  if (!call) notFound();

  const { data: requestRows } = await db
    .from("requests")
    .select("id, kind, status, urgent, created_at, caller_name, callback_number, language, details")
    .eq("business_id", viewer.businessId)
    .eq("call_id", call.id)
    .order("created_at", { ascending: true });
  const requests: RequestLike[] = ((requestRows ?? []) as unknown as Record<string, unknown>[]).map((row) => ({
    id: String(row.id),
    kind: String(row.kind),
    status: String(row.status),
    urgent: row.urgent === true,
    created_at: String(row.created_at),
    caller_name: typeof row.caller_name === "string" ? row.caller_name : null,
    callback_number: typeof row.callback_number === "string" ? row.callback_number : null,
    language: typeof row.language === "string" ? row.language : null,
    details: plainDetails(row.details),
  }));

  const callLanguage = asLanguage(call.language);
  const lines = normalizeTranscript(call.transcript, callLanguage);
  const when = formatCallDateLong(call.started_at ?? call.created_at, viewer.businessTimezone);

  return (
    <>
      <div className="mb-5">
        <Link href="/dashboard" className={`${btnSecondary} min-h-10 px-3.5 text-sm`}>
          <span aria-hidden="true">←</span> All calls
        </Link>
      </div>

      <header className="mb-6">
        <p className="eyebrow">
          <span className="eyebrow-dot" aria-hidden="true" />
          Call details
        </p>
        <h1 className="display mt-3 text-[clamp(1.7rem,4.5vw,2.3rem)] font-extrabold leading-tight tracking-[-0.03em] text-moon">
          {formatCaller(call.caller_number)}
        </h1>
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-mist">
          <span>{when}</span>
          <span aria-hidden="true" className="text-haze">
            ·
          </span>
          <span className="tabular-nums">{formatDuration(call.duration_seconds)}</span>
          {callLanguage && (
            <>
              <span aria-hidden="true" className="text-haze">
                ·
              </span>
              <LanguageChip code={callLanguage} variant="solid" />
            </>
          )}
          <Badge tone={outcomeTone(call.outcome)}>{outcomeLabel(call.outcome)}</Badge>
        </div>
      </header>

      <div className="space-y-6">
        <Panel title="Summary in English">
          <p className="text-[15px] leading-relaxed text-moon">
            {call.summary_en?.trim() || "No summary was saved for this call."}
          </p>
        </Panel>

        {requests.length > 0 && (
          <Panel title={requests.length === 1 ? "Request from this call" : "Requests from this call"}>
            <div className="space-y-3">
              {requests.map((request) => (
                <RequestCard key={request.id} request={request} timeZone={viewer.businessTimezone} />
              ))}
            </div>
          </Panel>
        )}

        <Panel
          title="Transcript"
          description="Each line is tagged with the language spoken. Urdu and other non-English lines keep their own script."
        >
          {lines.length === 0 ? (
            <p className="text-sm text-mist">No transcript was saved for this call.</p>
          ) : (
            <div className="flex flex-col gap-2.5">
              {lines.map((line, index) => (
                <TranscriptBubble
                  key={index}
                  who={line.who}
                  lang={line.language ?? undefined}
                  voice={line.who === "agent" ? (line.language ?? callLanguage ?? undefined) : undefined}
                >
                  {line.text}
                </TranscriptBubble>
              ))}
            </div>
          )}
        </Panel>
      </div>
    </>
  );
}
