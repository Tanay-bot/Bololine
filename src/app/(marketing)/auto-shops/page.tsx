import type { Metadata } from "next";
import { IndustryPage } from "@/components/IndustryPage";
import { getIndustry } from "@/lib/industries";

export const metadata: Metadata = {
  title: "Auto shops",
  description: getIndustry("auto-shops").intro,
};

export default function Page() {
  return <IndustryPage slug="auto-shops" />;
}
