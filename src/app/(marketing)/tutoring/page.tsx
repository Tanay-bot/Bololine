import { IndustryPage, industryMetadata } from "@/components/industry/IndustryPage";

export const metadata = industryMetadata("tutoring");

export default function Page() {
  return <IndustryPage slug="tutoring" />;
}
