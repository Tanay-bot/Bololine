import Link from "next/link";
import { DemoCallButton } from "./DemoCallButton";

export function CtaBand({ title = "Hear it answer for yourself" }: { title?: string }) {
  return (
    <section className="bg-teal-brand px-4 py-14 text-cream">
      <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight">{title}</h2>
          <p className="mt-2 text-lg text-cream/85">
            Call our demo restaurant, then join the list for one of five founding spots.
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:items-end">
          <DemoCallButton size="md" tone="light" />
          <Link href="/get-started" className="font-semibold underline underline-offset-4">
            Join the waitlist →
          </Link>
        </div>
      </div>
    </section>
  );
}
