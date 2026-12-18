import Link from "next/link";
import { site } from "@/lib/site";

// The tap-to-call demo button, set as a tear-off ticket on the poster.
// Until DEMO_PHONE_NUMBER is set it shows the "opening soon" placeholder and
// leads to the waitlist, like the shared DemoCallButton.
export function DemoTicket({ tone = "ink" }: { tone?: "ink" | "chili" }) {
  const n = site.demoNumber;
  const cls = `kc-ticket kc-ticket--${tone}`;

  const body = n ? (
    <>
      <span className="kc-ticket-main">
        Call the demo
        <span className="kc-ticket-num">{n.display}</span>
      </span>
      <span className="kc-ticket-sub">Try it in Hindi, Spanish, or any of 6 languages</span>
    </>
  ) : (
    <>
      <span className="kc-ticket-main">Demo line opening soon</span>
      <span className="kc-ticket-sub">Join the list to hear it first</span>
    </>
  );

  const inner = (
    <>
      <span className="kc-ticket-icon" aria-hidden="true">
        <PhoneIcon />
      </span>
      <span className="kc-ticket-text">{body}</span>
      <span className="kc-ticket-stub" aria-hidden="true">
        {n ? "CALL" : "JOIN"}
      </span>
    </>
  );

  return n ? (
    <a href={`tel:${n.tel}`} data-track="demo_tap" className={cls}>
      {inner}
    </a>
  ) : (
    <Link href="/get-started?demo=1" className={cls}>
      {inner}
    </Link>
  );
}

export function PhoneIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} width="24" height="24" fill="currentColor" aria-hidden="true">
      <path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z" />
    </svg>
  );
}

// A round rubber-stamp button that follows you down the page.
export function Stamp() {
  const n = site.demoNumber;
  const ring = n ? `CALL THE DEMO ✱ ${n.display} ✱ ` : "DEMO LINE OPENING SOON ✱ JOIN THE LIST ✱ ";
  const label = n ? `Call the demo: ${n.display}` : "Demo line opening soon. Join the list to hear it first";
  const content = (
    <>
      <svg viewBox="0 0 100 100" className="kc-stamp-ring" aria-hidden="true">
        <defs>
          <path id="kc-stamp-path" d="M50 50 m-38 0 a38 38 0 1 1 76 0 a38 38 0 1 1 -76 0" />
        </defs>
        <text>
          <textPath href="#kc-stamp-path" textLength="236">
            {ring}
          </textPath>
        </text>
      </svg>
      <PhoneIcon className="kc-stamp-icon" />
    </>
  );
  return n ? (
    <a href={`tel:${n.tel}`} data-track="demo_tap" className="kc-stamp" aria-label={label}>
      {content}
    </a>
  ) : (
    <Link href="/get-started?demo=1" className="kc-stamp" aria-label={label}>
      {content}
    </Link>
  );
}
