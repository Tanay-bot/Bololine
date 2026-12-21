import type { Metadata } from "next";
import { Suspense } from "react";
import { RequestActions } from "@/components/dashboard/RequestActions";
import { RequestCard } from "@/components/dashboard/RequestCard";
import { EmptyState, Notice, PageSkeleton, PageTitle } from "@/components/dashboard/ui";
import { requireOwner } from "@/lib/auth/session";
import { groupOpenRequests, plainDetails, type RequestLike } from "@/lib/dashboard/requests";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Inbox" };

export default function InboxPage() {
  return (
    <Suspense fallback={<PageSkeleton label="inbox" />}>
      <InboxView />
    </Suspense>
  );
}

async function InboxView() {
  const viewer = await requireOwner();
  const db = await createSupabaseServerClient();
  if (!db) {
    return (
      <>
        <PageTitle title="Inbox" />
        <Notice tone="error">The dashboard is not connected to the database yet.</Notice>
      </>
    );
  }

  const { data, error } = await db
    .from("requests")
    .select("id, kind, status, urgent, created_at, caller_name, callback_number, language, details")
    .eq("business_id", viewer.businessId)
    .eq("status", "new")
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) {
    console.error("[dashboard] inbox load failed", error.message);
    return (
      <>
        <PageTitle title="Inbox" />
        <Notice tone="error">The inbox could not be loaded right now. Refresh the page to try again.</Notice>
      </>
    );
  }

  const rows: RequestLike[] = ((data ?? []) as unknown as Record<string, unknown>[]).map((row) => ({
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
  const groups = groupOpenRequests(rows);

  return (
    <>
      <PageTitle
        eyebrow={viewer.businessName ?? "Owner dashboard"}
        title="Inbox"
        lede="Messages, booking requests and order requests the assistant took for you. Urgent requests come first. Confirming or declining will text the caller in their language once caller texts turn on."
      />

      {groups.length === 0 ? (
        <EmptyState title="All clear">
          New messages, booking requests and order requests show up here as soon as a caller leaves them.
        </EmptyState>
      ) : (
        <div className="space-y-8">
          {groups.map((group) => (
            <section key={group.kind} aria-labelledby={`inbox-${group.kind}`}>
              <h2 id={`inbox-${group.kind}`} className="mb-3 text-base font-bold text-moon">
                {group.label} <span className="font-normal text-haze">({group.items.length})</span>
              </h2>
              <div className="space-y-3">
                {group.items.map((request) => (
                  <RequestCard key={request.id} request={request} timeZone={viewer.businessTimezone}>
                    <RequestActions requestId={request.id} kind={request.kind} />
                  </RequestCard>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
