import { IndustryPage, industryMetadata } from "@/components/industry/IndustryPage";

export const metadata = industryMetadata("restaurants");

export default function Page() {
  return <IndustryPage slug="restaurants" />;
}
