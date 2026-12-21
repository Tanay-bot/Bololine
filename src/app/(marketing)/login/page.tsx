import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/LoginForm";
import { getViewer } from "@/lib/auth/session";
import { homeForRole, safeNextPath } from "@/lib/auth/redirect";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Owner sign-in",
  description: `Sign in to the ${site.name} owner dashboard with a link sent to your email.`,
  robots: { index: false },
};

const NOTICES: Record<string, string> = {
  not_invited:
    "That email is not on the BoloLine list yet. Ask the BoloLine team to add you, then try again. (If you were just invited, open the invite link from your email.)",
  link: "That sign-in link is expired or was already used. Enter your email and we will send a new one.",
  config: "Sign-in is not set up yet. Please try again soon. If it still fails, ask the BoloLine team to check the sign-in settings.",
};

type Search = Promise<{ error?: string | string[]; next?: string | string[] }>;

export default function LoginPage({ searchParams }: { searchParams: Search }) {
  return (
    <section aria-labelledby="login-title" className="relative isolate">
      <div className="mx-auto grid w-full max-w-site grid-cols-[minmax(0,1fr)] items-start gap-10 px-gutter py-14 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-16 lg:py-20">
        <div>
          <p className="eyebrow">
            <span className="eyebrow-dot" aria-hidden="true" />
            Owner sign-in
          </p>
          <h1 id="login-title" className="display text-display-lg mt-5 text-balance text-moon">
            Sign in to your <em className="text-voice">dashboard.</em>
          </h1>
          <p className="mt-5 max-w-prose text-pretty text-lede text-mist">
            See every call, transcript and request your BoloLine receptionist handles. No password: we email you a
            link that signs you in.
          </p>
          <Suspense
            fallback={
              <div className="mt-8 h-64 max-w-md animate-pulse rounded-card bg-night-800/70" aria-hidden="true" />
            }
          >
            <LoginPanel searchParams={searchParams} />
          </Suspense>
        </div>

        <aside className="rounded-card border border-white/[0.07] bg-night-900/70 p-6 sm:p-7">
          <h2 className="eyebrow">
            <span className="eyebrow-dot" aria-hidden="true" />
            What you get
          </h2>
          <ul className="mt-5 space-y-4 text-[15px] leading-relaxed text-mist">
            <li>
              <strong className="text-moon">Calls.</strong> Every call with a one-line English summary, the caller
              number, language and length. Tap a call for the full transcript.
            </li>
            <li>
              <strong className="text-moon">Inbox.</strong> Messages, booking requests and order requests in one list.
              Mark a message done, or confirm and decline a booking or order.
            </li>
            <li>
              <strong className="text-moon">Your business info.</strong> Edit hours, address, FAQs, menu or services
              with prices, and offered languages. The assistant uses the new facts on the next call.
            </li>
            <li>
              <strong className="text-moon">Setup.</strong> Step-by-step call forwarding for your carrier, and a test
              call to check it.
            </li>
          </ul>
          <p className="mt-6 text-sm leading-relaxed text-haze">
            Only emails added by the BoloLine team can sign in. Need access?{" "}
            {site.teamEmail ? (
              <a className="link-glow" href={`mailto:${site.teamEmail}`}>
                {site.teamEmail}
              </a>
            ) : (
              <a className="link-glow" href="/get-started">
                Join the waitlist
              </a>
            )}
          </p>
        </aside>
      </div>
    </section>
  );
}

async function LoginPanel({ searchParams }: { searchParams: Search }) {
  const sp = await searchParams;
  const viewer = await getViewer();
  if (viewer) redirect(homeForRole(viewer.role));

  const rawError = Array.isArray(sp.error) ? sp.error[0] : sp.error;
  const initialNotice = rawError ? (NOTICES[rawError] ?? NOTICES.link) : undefined;
  const rawNext = Array.isArray(sp.next) ? sp.next[0] : sp.next;
  const next = safeNextPath(rawNext) ?? undefined;

  return (
    <div className="mt-8 max-w-md">
      <LoginForm next={next} initialNotice={initialNotice} />
      <p className="mt-4 text-sm leading-relaxed text-haze">
        Opening the link on a phone? Request it from the phone you will use, in the same browser.{" "}
        <a className="link-glow" href="/get-started">
          Not a BoloLine business yet?
        </a>
      </p>
    </div>
  );
}
