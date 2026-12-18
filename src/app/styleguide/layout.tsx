import type { Metadata, Viewport } from "next";
import { NightRoot } from "@/components/ui/NightRoot";

export const metadata: Metadata = {
  title: "Design system",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#05060a",
  colorScheme: "dark",
};

export default function StyleguideLayout({ children }: LayoutProps<"/styleguide">) {
  return <NightRoot>{children}</NightRoot>;
}
