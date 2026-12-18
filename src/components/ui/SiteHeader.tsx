import Link from "next/link";
import { INDUSTRIES } from "@/lib/industries";
import { NAV } from "@/lib/site";
import { HeaderBehavior } from "./HeaderBehavior";
import { Logo } from "./Logo";
import s from "./ui.module.css";

const INDUSTRY_HREFS = new Set(INDUSTRIES.map((i) => `/${i.slug}`));

/**
 * Sticky glass header. Nav items come from NAV in src/lib/site.ts; the four
 * industry pages fold into an "Industries" menu on wide screens. Both menus
 * are native <details>, so they work without JavaScript.
 * `current` = the active href, for aria-current.
 */
export function SiteHeader({ current }: { current?: string }) {
  const industries = NAV.filter((n) => INDUSTRY_HREFS.has(n.href));
  const main = NAV.filter((n) => !INDUSTRY_HREFS.has(n.href));
  const firstIndustry = NAV.findIndex((n) => INDUSTRY_HREFS.has(n.href));
  const before = main.filter((n) => NAV.indexOf(n) < firstIndustry);
  const after = main.filter((n) => NAV.indexOf(n) > firstIndustry);
  const aria = (href: string) => (current === href ? ("page" as const) : undefined);

  return (
    <header className={s.header} data-site-header>
      <HeaderBehavior />
      <div className={s.headerInner}>
        <Link href="/" aria-label="BoloLine home" className="rounded-lg">
          <Logo />
        </Link>

        <nav aria-label="Main" className={s.navWide}>
          {before.map((n) => (
            <Link key={n.href} href={n.href} className={s.navLink} aria-current={aria(n.href)}>
              {n.label}
            </Link>
          ))}
          <details className={s.navDrop}>
            <summary className={s.navLink}>
              Industries <span aria-hidden="true">▾</span>
            </summary>
            <div className={s.navDropPanel}>
              {industries.map((n) => (
                <Link key={n.href} href={n.href} className={s.navDropLink} aria-current={aria(n.href)}>
                  {n.label}
                </Link>
              ))}
            </div>
          </details>
          {after.map((n) => (
            <Link key={n.href} href={n.href} className={s.navLink} aria-current={aria(n.href)}>
              {n.label}
            </Link>
          ))}
          <span className={s.navRule} aria-hidden="true" />
          <Link href="/login" className={s.navLink} aria-current={aria("/login")}>
            Owner sign-in
          </Link>
          <Link href="/get-started" className={s.navCta}>
            Get started
          </Link>
        </nav>

        <details className={s.menu}>
          <summary className={s.menuButton}>
            <span className={s.menuIcon} aria-hidden="true">
              <i />
              <i />
            </span>
            Menu
          </summary>
          <nav aria-label="Main" className={s.menuPanel}>
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className={s.menuLink} aria-current={aria(n.href)}>
                {n.label}
              </Link>
            ))}
            <Link href="/login" className={s.menuLink} aria-current={aria("/login")}>
              Owner sign-in
            </Link>
            <Link href="/get-started" className={s.menuCta}>
              Get started
            </Link>
          </nav>
        </details>
      </div>
    </header>
  );
}
