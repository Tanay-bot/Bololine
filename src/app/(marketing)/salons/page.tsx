import type { Metadata } from "next";
import { IndustryPage } from "@/components/IndustryPage";
import { getIndustry } from "@/lib/industries";

export const metadata: Metadata = {
  title: "Salons",
  description: getIndustry("salons").intro,
};

export default function Page() {
  return <IndustryPage slug="salons" />;
}
