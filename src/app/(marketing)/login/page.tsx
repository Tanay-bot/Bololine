import type { Metadata } from "next";
import Link from "next/link";
import { Section } from "@/components/Section";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Owner sign-in",
  robots: { index: false },
};

// Placeholder until Milestone 3, when owners sign in with an email magic link
// (Supabase Auth) and land on their dashboard.
export default function LoginPage() {
  return (
    <Section>
      <div className="mx-auto max-w-md rounded-3xl border border-ink/10 bg-white p-8 text-center">
        <h1 className="text-3xl font-extrabold">Owner sign-in</h1>
        <p className="mt-3 text-lg text-ink-soft">
          The owner dashboard opens in January 2027 for our first businesses. You’ll sign in with a link sent to your
          email.
        </p>
        <p className="mt-6 text-ink-soft">
          Not a BoloLine business yet?{" "}
          <Link href="/get-started" className="font-semibold text-teal-deep underline underline-offset-4">
            Join the waitlist
          </Link>
        </p>
        {site.teamEmail && (
          <p className="mt-2 text-sm text-ink-soft">
            Need help? <a className="underline" href={`mailto:${site.teamEmail}`}>{site.teamEmail}</a>
          </p>
        )}
      </div>
    </Section>
  );
}
