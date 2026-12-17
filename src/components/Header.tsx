import Link from "next/link";
import { NAV } from "@/lib/site";
import { Logo } from "./Logo";

// The mobile menu is a native <details> element, so it needs no JavaScript.
export function Header() {
  return (
    <header className="sticky top-0 z-30 border-b border-ink/10 bg-cream/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" aria-label="BoloLine home">
          <Logo />
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-5 text-sm font-medium lg:flex">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} className="text-ink-soft hover:text-ink">
              {item.label}
            </Link>
          ))}
          <Link href="/login" className="text-ink-soft hover:text-ink">
            Owner sign-in
          </Link>
          <Link
            href="/get-started"
            className="rounded-full bg-teal-brand px-4 py-2 font-semibold text-cream hover:bg-teal-deep"
          >
            Get started
          </Link>
        </nav>

        <details className="relative lg:hidden">
          <summary className="cursor-pointer rounded-full border border-ink/15 px-4 py-2 text-sm font-semibold">
            Menu
          </summary>
          <nav
            aria-label="Main"
            className="absolute right-0 mt-2 flex w-64 flex-col rounded-2xl border border-ink/10 bg-white p-2 shadow-xl"
          >
            {NAV.map((item) => (
              <Link key={item.href} href={item.href} className="rounded-lg px-3 py-3 text-base hover:bg-sand">
                {item.label}
              </Link>
            ))}
            <Link href="/login" className="rounded-lg px-3 py-3 text-base hover:bg-sand">
              Owner sign-in
            </Link>
            <Link
              href="/get-started"
              className="mt-1 rounded-lg bg-teal-brand px-3 py-3 text-center font-semibold text-cream"
            >
              Get started
            </Link>
          </nav>
        </details>
      </div>
    </header>
  );
}
