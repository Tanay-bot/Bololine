import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { AdminChrome } from "@/components/dashboard/chrome";
import { ChromeSkeleton } from "@/components/dashboard/ui";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · BoloLine admin" },
  robots: { index: false, follow: false },
};

// Team admin area. The shell reads cookies (session) at request time, so it
// streams in behind a Suspense boundary. requireAdmin redirects signed-out
// visitors to /login and owners to /dashboard.
export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<ChromeSkeleton />}>
      <AdminChrome>{children}</AdminChrome>
    </Suspense>
  );
}
