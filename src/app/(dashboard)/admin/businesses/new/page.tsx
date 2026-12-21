import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { NewBusinessForm } from "@/components/admin/NewBusinessForm";
import { Notice, PageSkeleton, PageTitle, btnSecondary } from "@/components/dashboard/ui";
import { requireAdmin } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Add business" };

export default function NewBusinessPage() {
  return (
    <Suspense fallback={<PageSkeleton label="form" />}>
      <NewBusinessView />
    </Suspense>
  );
}

async function NewBusinessView() {
  await requireAdmin();

  let freePhones: { id: string; e164Number: string }[] = [];
  const db = await createSupabaseServerClient();
  if (db) {
    const { data, error } = await db
      .from("phone_numbers")
      .select("id, e164_number")
      .is("business_id", null)
      .order("e164_number", { ascending: true });
    if (error) console.error("[admin] free phone list failed", error.message);
    freePhones = ((data ?? []) as unknown as { id: string; e164_number: string }[]).map((p) => ({
      id: p.id,
      e164Number: p.e164_number,
    }));
  }

  return (
    <>
      <div className="mb-5">
        <Link href="/admin" className={`${btnSecondary} min-h-10 px-3.5 text-sm`}>
          <span aria-hidden="true">←</span> All businesses
        </Link>
      </div>
      <PageTitle
        eyebrow="BoloLine team"
        title="Add business"
        lede="Create a business from a type starter. BoloLine adds starter FAQs, notes and catalog categories for that type; you and the owner fill in the real facts next."
      />
      {!db && (
        <div className="mb-4">
          <Notice tone="error">The admin area is not connected to the database yet.</Notice>
        </div>
      )}
      <div className="max-w-3xl">
        <NewBusinessForm freePhones={freePhones} />
      </div>
    </>
  );
}
