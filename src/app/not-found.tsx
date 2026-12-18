import type { Metadata } from "next";
import { MissedPage } from "@/components/conversion/MissedPage";
import { NightRoot } from "@/components/ui/NightRoot";
import { SiteFooter } from "@/components/ui/SiteFooter";
import { SiteHeader } from "@/components/ui/SiteHeader";

export const metadata: Metadata = {
  title: "Page not found",
  description: "This page didn’t pick up, but BoloLine always does.",
};

// Outside the (marketing) layout, so it brings its own night shell.
export default function NotFound() {
  return (
    <NightRoot>
      <SiteHeader />
      <main id="main" className="flex-1">
        <MissedPage />
      </main>
      <SiteFooter />
    </NightRoot>
  );
}
