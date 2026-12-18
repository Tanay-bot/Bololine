import Link from "next/link";
import { site } from "@/lib/site";
import s from "./ui.module.css";

function PhoneIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z" />
    </svg>
  );
}

/**
 * The big tap-to-call demo button. A real `tel:` link (with
 * data-track="demo_tap") once DEMO_PHONE_NUMBER is set; until then
 * "Demo line opening soon", linking to /get-started?demo=1.
 *
 * Server component: it reads site.demoNumber, which only exists on the
 * server. Render it from a server component and pass it into client
 * components as children, never import it into a "use client" file.
 */
export function CallButton({
  size = "lg",
  tone = "glow",
  id,
  className = "",
}: {
  size?: "lg" | "md";
  /** glow: teal→amber gradient (default). quiet: glass, for repeated use lower on a page. */
  tone?: "glow" | "quiet";
  id?: string;
  className?: string;
}) {
  const n = site.demoNumber;
  const cls = `${s.cta} ${size === "md" ? s.ctaMd : ""} ${tone === "quiet" ? s.ctaQuiet : ""} ${className}`;
  const inner = (main: React.ReactNode, sub: string) => (
    <>
      <span className={s.ctaIcon} aria-hidden="true">
        <span className={s.ctaPing} />
        <PhoneIcon className={s.ctaPhone} />
      </span>
      <span className={s.ctaText}>
        <span className={s.ctaMain}>{main}</span>
        <span className={s.ctaSub}>{sub}</span>
      </span>
      <span className={s.ctaArrow} aria-hidden="true">
        →
      </span>
    </>
  );

  if (!n) {
    return (
      <Link id={id} href="/get-started?demo=1" className={cls}>
        {inner("Demo line opening soon", "Join the list to hear it first")}
      </Link>
    );
  }
  return (
    <a id={id} href={`tel:${n.tel}`} data-track="demo_tap" className={cls}>
      {inner(
        <>
          Call the demo: <span className="whitespace-nowrap">{n.display}</span>
        </>,
        "Try it in Hindi, Spanish, or any of 6 languages",
      )}
    </a>
  );
}

export { PhoneIcon };
