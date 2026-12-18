import Link from "next/link";
import { INDUSTRIES } from "@/lib/industries";
import { LANGUAGES } from "@/lib/options";
import { NAV, site } from "@/lib/site";
import { LanguageChip } from "./LanguageChip";
import { Logo } from "./Logo";
import { PricingTag } from "./PricingTag";
import s from "./ui.module.css";

const INDUSTRY_HREFS = new Set(INDUSTRIES.map((i) => `/${i.slug}`));

/** Site footer: links from NAV, the six languages, cities, price line, and a giant "Bolo." */
export function SiteFooter() {
  const product = NAV.filter((n) => !INDUSTRY_HREFS.has(n.href));
  const industries = NAV.filter((n) => INDUSTRY_HREFS.has(n.href));
  return (
    <footer className={s.footer}>
      <div className="mx-auto w-full max-w-site px-gutter">
        <div className={s.footerTop}>
          <div className="max-w-sm">
            <Link href="/" aria-label="BoloLine home" className="inline-block rounded-lg">
              <Logo />
            </Link>
            <p className="mt-4 text-[15px] leading-relaxed text-mist">
              {site.tagline}. A done-for-you AI phone receptionist for {site.area}.
            </p>
            <p className="mt-3 text-sm text-haze">
              <span className="accent text-base text-moon">Bolo</span> means “speak” in Hindi and Urdu.
            </p>
            <ul className={s.footerLangs} aria-label="Languages BoloLine answers in">
              {LANGUAGES.map((l) => (
                <li key={l.code}>
                  <LanguageChip code={l.code} />
                </li>
              ))}
            </ul>
          </div>
          <nav aria-label="Footer" className={s.footerCols}>
            <div>
              <p className="kicker">BoloLine</p>
              <ul>
                {product.map((n) => (
                  <li key={n.href}>
                    <Link href={n.href}>{n.label}</Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="kicker">Industries</p>
              <ul>
                {industries.map((n) => (
                  <li key={n.href}>
                    <Link href={n.href}>{n.label}</Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="kicker">Owners</p>
              <ul>
                <li>
                  <Link href="/get-started">Get started</Link>
                </li>
                <li>
                  <Link href="/login">Owner sign-in</Link>
                </li>
                <li>
                  <Link href="/privacy">Privacy</Link>
                </li>
                <li>
                  <Link href="/terms">Terms</Link>
                </li>
                {site.teamEmail && (
                  <li>
                    <a href={`mailto:${site.teamEmail}`}>{site.teamEmail}</a>
                  </li>
                )}
              </ul>
            </div>
          </nav>
        </div>
        <div className={s.footerBar}>
          <p>{site.cities.join(" · ")}</p>
          <p>
            <PricingTag variant="inline" />
          </p>
        </div>
      </div>
      <p className={s.footerBig} aria-hidden="true">
        Bolo<span>.</span>
      </p>
    </footer>
  );
}
