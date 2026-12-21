import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { OwnerChrome } from "@/components/dashboard/chrome";
import { ChromeSkeleton } from "@/components/dashboard/ui";

export const metadata: Metadata = {
  title: { default: "Dashboard", template: "%s · BoloLine dashboard" },
  robots: { index: false, follow: false },
};

// The shell reads cookies (session) at request time, so it streams in behind a
// Suspense boundary (required with cacheComponents). requireOwner redirects
// signed-out visitors to /login and team admins to /admin.
export default function OwnerLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<ChromeSkeleton />}>
      <OwnerChrome>{children}</OwnerChrome>
    </Suspense>
  );
}
