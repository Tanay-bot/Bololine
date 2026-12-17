import Link from "next/link";
import { site } from "@/lib/site";

// The big tap-to-call button. The number comes from DEMO_PHONE_NUMBER; until
// that is set (Milestone 2) it shows a placeholder that leads to the waitlist.
export function DemoCallButton({ size = "lg", tone = "brand" }: { size?: "lg" | "md"; tone?: "brand" | "light" }) {
  const pad = size === "lg" ? "px-6 py-4 text-lg sm:text-xl" : "px-5 py-3 text-base";
  const colors =
    tone === "light"
      ? "bg-cream text-teal-deep hover:bg-white"
      : "bg-teal-brand text-cream hover:bg-teal-deep shadow-lg shadow-teal-brand/25";
  const n = site.demoNumber;

  if (!n) {
    return (
      <Link
        href="/get-started?demo=1"
        className={`inline-flex items-center gap-3 rounded-full font-bold ${pad} ${colors}`}
      >
        <PhoneIcon />
        <span>
          Demo line opening soon
          <span className="block text-sm font-medium">Join the list to hear it first</span>
        </span>
      </Link>
    );
  }

  return (
    <a
      href={`tel:${n.tel}`}
      data-track="demo_tap"
      className={`inline-flex items-center gap-3 rounded-full font-bold ${pad} ${colors}`}
    >
      <PhoneIcon />
      <span>
        Call the demo: <span className="whitespace-nowrap">{n.display}</span>
        <span className="block text-sm font-medium">Try it in Hindi, Spanish, or any of 6 languages</span>
      </span>
    </a>
  );
}

function PhoneIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-7 w-7 shrink-0" fill="currentColor" aria-hidden="true">
      <path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z" />
    </svg>
  );
}
