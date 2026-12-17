import Link from "next/link";
import { NAV, site } from "@/lib/site";
import { Logo } from "./Logo";

export function Footer() {
  return (
    <footer className="mt-auto bg-ink text-cream/80">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-[1.5fr_1fr_1fr]">
        <div className="space-y-3">
          <Logo tone="light" />
          <p className="max-w-sm text-sm">
            An AI phone receptionist for {site.cities.join(", ")} and the rest of {site.area}.
          </p>
          <p className="text-sm">
            <span lang="hi">“Bolo”</span> means “speak” in Hindi and Urdu.
          </p>
          {site.teamEmail && (
            <p className="text-sm">
              <a className="underline hover:text-cream" href={`mailto:${site.teamEmail}`}>
                {site.teamEmail}
              </a>
            </p>
          )}
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-2 text-sm sm:col-span-2 sm:grid-cols-3">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} className="hover:text-cream">
              {item.label}
            </Link>
          ))}
          <Link href="/get-started" className="hover:text-cream">
            Get started
          </Link>
          <Link href="/login" className="hover:text-cream">
            Owner sign-in
          </Link>
          <Link href="/privacy" className="hover:text-cream">
            Privacy
          </Link>
          <Link href="/terms" className="hover:text-cream">
            Terms
          </Link>
        </nav>
      </div>
      <div className="border-t border-cream/10 py-4 text-center text-xs text-cream/75">
        © 2026 BoloLine · Built by students in Fort Bend County, Texas
      </div>
    </footer>
  );
}
