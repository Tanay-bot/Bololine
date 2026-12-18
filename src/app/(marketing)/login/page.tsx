import type { Metadata } from "next";
import { LockedDashboard } from "@/components/conversion/LockedDashboard";
import s from "@/components/conversion/conversion.module.css";
import { Button } from "@/components/ui/Button";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Owner sign-in",
  description: `The ${site.name} owner dashboard opens in January 2027. Owners will sign in with a link sent to their email.`,
  robots: { index: false },
};

const HOW = [
  "Type the email you gave us at setup.",
  "Tap the sign-in link we send you. No password to remember.",
  "See every call, transcript and request in one place.",
] as const;

// Placeholder until Milestone 3, when owners sign in with an email magic link
// (Supabase Auth) and land on their dashboard.
export default function LoginPage() {
  return (
    <section aria-labelledby="login-title" className={`${s.loginHero} relative isolate`}>
      <div className="mx-auto grid w-full max-w-site grid-cols-[minmax(0,1fr)] items-center gap-14 px-gutter lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-16">
        <div>
          <p className="eyebrow">
            <span className="eyebrow-dot" aria-hidden="true" />
            Owner sign-in
          </p>
          <h1 id="login-title" className="display text-display-xl mt-5 text-balance text-moon">
            Your dashboard opens <em className="text-voice">January 2027.</em>
          </h1>
          <p className="mt-5 max-w-prose text-pretty text-lede text-mist">
            The owner dashboard opens in January 2027 for our first businesses. You’ll sign in with a link sent to your
            email.
          </p>

          <h2 className="kicker mt-10">How sign-in will work</h2>
          <ol className={s.how}>
            {HOW.map((step, i) => (
              <li key={step}>
                <span aria-hidden="true">{i + 1}</span>
                {step}
              </li>
            ))}
          </ol>

          <div className={s.loginCta}>
            <p className="text-[17px] font-bold text-moon">Not a {site.name} business yet?</p>
            <Button href="/get-started" size="lg" className="mt-4 w-full sm:w-auto">
              Join the waitlist <span aria-hidden="true">→</span>
            </Button>
            {site.teamEmail && (
              <p className="mt-4 text-sm text-mist">
                Need help?{" "}
                <a className="link-glow" href={`mailto:${site.teamEmail}`}>
                  {site.teamEmail}
                </a>
              </p>
            )}
          </div>
        </div>
        <LockedDashboard />
      </div>
    </section>
  );
}
