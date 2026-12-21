import type { Metadata } from "next";
import { Suspense } from "react";
import { BusinessEditor } from "@/components/dashboard/BusinessEditor";
import { Notice, PageSkeleton, PageTitle } from "@/components/dashboard/ui";
import { templateFor } from "@/lib/agent/templates";
import { requireOwner } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Business info" };

export default function BusinessPage() {
  return (
    <Suspense fallback={<PageSkeleton label="business info" />}>
      <BusinessView />
    </Suspense>
  );
}

type BusinessRow = {
  id: string;
  name: string;
  type: string;
  address: string | null;
  timezone: string;
  primary_language: string;
  offered_languages: string[] | null;
};

async function BusinessView() {
  const viewer = await requireOwner();
  const db = await createSupabaseServerClient();
  if (!db) {
    return (
      <>
        <PageTitle title="Business info" />
        <Notice tone="error">The dashboard is not connected to the database yet.</Notice>
      </>
    );
  }

  const [bizResult, knowledgeResult, catalogResult] = await Promise.all([
    db
      .from("businesses")
      .select("id, name, type, address, timezone, primary_language, offered_languages")
      .eq("id", viewer.businessId)
      .maybeSingle(),
    db.from("business_knowledge").select("hours, faqs, notes").eq("business_id", viewer.businessId).maybeSingle(),
    db
      .from("catalog_items")
      .select("name, description, price_cents, category, active")
      .eq("business_id", viewer.businessId)
      .order("category", { ascending: true })
      .order("name", { ascending: true }),
  ]);

  const business = bizResult.data as unknown as BusinessRow | null;
  if (bizResult.error || !business) {
    console.error("[dashboard] business load failed", bizResult.error?.message ?? "no row");
    return (
      <>
        <PageTitle title="Business info" />
        <Notice tone="error">Your business info could not be loaded right now. Refresh to try again.</Notice>
      </>
    );
  }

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
  const template = templateFor(business.type);

  return (
    <>
      <PageTitle
        eyebrow={business.name}
        title="Business info"
        lede="Keep this up to date. When you save, BoloLine rebuilds your voice assistant so the next call uses the new facts."
      />
      <BusinessEditor
        variant="owner"
        business={{
          id: business.id,
          name: business.name,
          type: business.type,
          address: business.address,
          timezone: business.timezone || "America/Chicago",
          primary_language: business.primary_language || "es",
          offered_languages: Array.isArray(business.offered_languages) ? business.offered_languages : [],
        }}
        knowledge={knowledge}
        items={items}
        template={{
          catalogTitle: template.catalogTitle,
          catalogCategories: template.catalogCategories,
          tool: template.tool,
        }}
      />
    </>
  );
}
