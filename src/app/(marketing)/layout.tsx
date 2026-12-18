import { NightRoot } from "@/components/ui/NightRoot";
import { SiteFooter } from "@/components/ui/SiteFooter";
import { SiteHeader } from "@/components/ui/SiteHeader";

// Every marketing page renders inside the night theme. Pages provide only
// their sections; the skip link, header and footer live here.
export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <NightRoot>
      <SiteHeader />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter />
    </NightRoot>
  );
}
