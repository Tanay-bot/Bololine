import type { ReactNode } from "react";
import { NightRoot } from "@/components/ui/NightRoot";

// Route group for the owner dashboard (/dashboard/*) and the admin area
// (/admin/*). Both have their own guarded shells (src/components/dashboard/chrome.tsx);
// this layout only applies the night theme and skip link.
export default function DashboardGroupLayout({ children }: { children: ReactNode }) {
  return <NightRoot>{children}</NightRoot>;
}
