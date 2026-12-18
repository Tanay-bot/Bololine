import Link from "next/link";
import { site } from "@/lib/site";

// The tap-to-call demo button, Concept A style. Same rules as
// src/components/DemoCallButton.tsx: a tel: link once DEMO_PHONE_NUMBER is set,
// otherwise a "Demo line opening soon" link to the waitlist.
export function DemoButton({ id }: { id?: string }) {
  const n = site.demoNumber;
  const inner = (main: React.ReactNode, sub: string) => (
    <>
      <span className="ca-cta-icon" aria-hidden="true">
        <span className="ca-cta-ping" />
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor">
          <path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z" />
        </svg>
      </span>
      <span className="ca-cta-text">
        <span className="ca-cta-main">{main}</span>
        <span className="ca-cta-sub">{sub}</span>
      </span>
      <span className="ca-cta-arrow" aria-hidden="true">
        →
      </span>
    </>
  );

  if (!n) {
    return (
      <Link id={id} href="/get-started?demo=1" className="ca-cta">
        {inner("Demo line opening soon", "Join the list to hear it first")}
      </Link>
    );
  }
  return (
    <a id={id} href={`tel:${n.tel}`} data-track="demo_tap" className="ca-cta">
      {inner(
        <>
          Call the demo: <span className="whitespace-nowrap">{n.display}</span>
        </>,
        "Try it in Hindi, Spanish, or any of 6 languages",
      )}
    </a>
  );
}
