import Link from "next/link";
import { CallButton } from "@/components/ui/CallButton";
import { TranscriptBubble } from "@/components/ui/TranscriptBubble";
import s from "./conversion.module.css";

const ROUTES = [
  { href: "/", label: "Home" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/pricing", label: "Pricing" },
  { href: "/get-started", label: "Get started" },
] as const;

/**
 * The 404: a missed call that BoloLine picks up. Pure CSS motion (the root
 * not-found ships with every route, so it stays a server component).
 */
export function MissedPage() {
  return (
    <section aria-labelledby="nf-title" className={`${s.nf} relative isolate`}>
      <span className={s.nfPoster} aria-hidden="true">
        404
      </span>
      <div className="mx-auto grid w-full max-w-site items-center gap-12 px-gutter lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-16">
        <div>
          <p className="eyebrow [--dot:var(--color-glow-red)]">
            <span className="eyebrow-dot" aria-hidden="true" />
            Error 404 · missed call
          </p>
          <h1 id="nf-title" className="display text-display-xl mt-5 text-balance text-moon">
            This page didn’t pick up… <em className="text-voice">but BoloLine always does.</em>
          </h1>
          <p className="mt-5 max-w-prose text-pretty text-lede text-mist">
            The link may be old, or the page has moved. Your customers’ calls won’t get lost like this.
          </p>
          <div className="mt-8">
            <CallButton size="md" tone="quiet" />
          </div>
        </div>

        <div className={s.nfCall}>
          <div className={s.nfMissed}>
            <span className={s.nfIcon} aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z" />
              </svg>
            </span>
            <span>
              <strong>Missed call</strong>
              <span>This page · not found</span>
            </span>
          </div>
          <div className={s.nfAnswered}>
            <span className={s.nfLive} aria-hidden="true" />
            <strong>BoloLine answered</strong>
            <span className={s.nfWave} aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
              <i />
            </span>
          </div>
          <div className={s.nfLines}>
            <TranscriptBubble who="caller" className={s.nfB1}>
              Hi, I’m looking for a page on your site.
            </TranscriptBubble>
            <TranscriptBubble who="agent" className={s.nfB2}>
              I don’t have that page, and I won’t guess. I can take you to one of these:
            </TranscriptBubble>
            <nav aria-label="Pages that exist" className={s.nfRoutes}>
              {ROUTES.map((r) => (
                <Link key={r.href} href={r.href}>
                  {r.label} <span aria-hidden="true">→</span>
                </Link>
              ))}
            </nav>
          </div>
        </div>
      </div>
    </section>
  );
}
