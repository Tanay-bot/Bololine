import type { Metadata } from "next";
import { LiveHero } from "@/components/ui/LiveHero";
import { SiteHeader } from "@/components/ui/SiteHeader";

export const metadata: Metadata = { title: "Hero test" };

// Performance test page: the header and the signature hero, nothing else.
export default function HeroTestPage() {
  return (
    <>
      <SiteHeader />
      <main id="main">
        <LiveHero />
      </main>
    </>
  );
}
