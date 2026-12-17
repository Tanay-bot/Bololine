import type { MetadataRoute } from "next";
import { site } from "@/lib/site";

const PATHS = ["", "/how-it-works", "/pricing", "/restaurants", "/salons", "/auto-shops", "/tutoring", "/faq", "/about", "/get-started"];

export default function sitemap(): MetadataRoute.Sitemap {
  return PATHS.map((p) => ({ url: `${site.url}${p}` }));
}
