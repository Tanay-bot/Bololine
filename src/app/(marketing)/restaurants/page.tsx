import type { Metadata } from "next";
import { IndustryPage } from "@/components/IndustryPage";
import { getIndustry } from "@/lib/industries";

export const metadata: Metadata = {
  title: "Restaurants",
  description: getIndustry("restaurants").intro,
};

export default function Page() {
  return <IndustryPage slug="restaurants" />;
}
