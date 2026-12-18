import { IndustryPage, industryMetadata } from "@/components/industry/IndustryPage";

export const metadata = industryMetadata("salons");

export default function Page() {
  return <IndustryPage slug="salons" />;
}
