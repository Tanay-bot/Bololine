import type { Metadata } from "next";
import { IndustryPage } from "@/components/IndustryPage";
import { getIndustry } from "@/lib/industries";

export const metadata: Metadata = {
  title: "Tutoring centers",
  description: getIndustry("tutoring").intro,
};

export default function Page() {
  return <IndustryPage slug="tutoring" />;
}
