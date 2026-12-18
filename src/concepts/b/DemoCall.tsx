import Link from "next/link";
import { site } from "@/lib/site";

// The tap-to-call demo button, restyled for the night map. Same behaviour as
// the shared DemoCallButton: a tel: link when DEMO_PHONE_NUMBER is set, and a
// "Demo line opening soon" placeholder that leads to the waitlist until then.

export function DemoCall({ size = "lg", id }: { size?: "lg" | "xl"; id?: string }) {
  const n = site.demoNumber;
  const cls = `cb-call ${size === "xl" ? "cb-call-xl" : ""}`;
  const inner = (title: React.ReactNode, sub: string) => (
    <>
      <span className="cb-call-icon" aria-hidden="true">
        <span className="cb-call-ring" />
        <span className="cb-call-ring cb-call-ring-2" />
        <svg viewBox="0 0 24 24" fill="currentColor">
          <path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z" />
        </svg>
      </span>
      <span className="cb-call-text">
        <span className="cb-call-title">{title}</span>
        <span className="cb-call-sub">{sub}</span>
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
