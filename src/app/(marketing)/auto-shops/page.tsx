import { IndustryPage, industryMetadata } from "@/components/industry/IndustryPage";

export const metadata = industryMetadata("auto-shops");

export default function Page() {
  return <IndustryPage slug="auto-shops" />;
}
