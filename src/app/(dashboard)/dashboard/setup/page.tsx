import type { Metadata } from "next";
import { Suspense } from "react";
import { ForwardingNumberForm, TestForwardingForm } from "@/components/dashboard/ForwardingForms";
import { Notice, PageSkeleton, PageTitle } from "@/components/dashboard/ui";
import { requireOwner } from "@/lib/auth/session";
import { carrierGuides } from "@/lib/dashboard/forwarding";
import { formatCallTime, formatCaller } from "@/lib/dashboard/format";
import { parseAllowlist } from "@/lib/sms/send";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { cleanToken } from "@/lib/text";
import { toUsE164 } from "@/lib/waitlist-schema";

export const metadata: Metadata = { title: "Setup" };

export default function SetupPage() {
  return (
    <Suspense fallback={<PageSkeleton label="setup" />}>
      <SetupView />
    </Suspense>
  );
}

type PhoneRow = {
  e164_number: string;
  owner_forwarding_number: string | null;
  forwarding_tested_at: string | null;
};

async function SetupView() {
  const viewer = await requireOwner();
  const db = await createSupabaseServerClient();
  if (!db) {
    return (
      <>
        <PageTitle title="Setup" />
        <Notice tone="error">The dashboard is not connected to the database yet.</Notice>
      </>
    );
  }

  const { data, error } = await db
    .from("phone_numbers")
    .select("e164_number, owner_forwarding_number, forwarding_tested_at")
    .eq("business_id", viewer.businessId)
    .limit(1)
    .maybeSingle();
  if (error) {
    console.error("[dashboard] setup load failed", error.message);
  }
  const phone = (data as unknown as PhoneRow | null) ?? null;
  const bololine = phone?.e164_number ?? null;
  const forwarding = phone?.owner_forwarding_number ?? null;
  const testedAt = phone?.forwarding_tested_at ?? null;
  const guides = carrierGuides(bololine);

  const twilioReady = Boolean(cleanToken(process.env.TWILIO_ACCOUNT_SID) && cleanToken(process.env.TWILIO_AUTH_TOKEN));
  const live = (process.env.SMS_LIVE ?? "").trim().toLowerCase() === "true";
  const allowlist = parseAllowlist(process.env.SMS_TEST_ALLOWLIST);
  const forwardingE164 = forwarding ? toUsE164(forwarding) : null;
  const canDial = Boolean(twilioReady && bololine && forwardingE164 && (live || allowlist.has(forwardingE164)));

  return (
    <>
      <PageTitle
        eyebrow={viewer.businessName ?? "Owner dashboard"}
        title="Setup"
        lede="Keep your current number. Forward the calls you miss to BoloLine, and the assistant answers your customers in their language."
      />

      <div className="space-y-6">
        <section className="rounded-card border border-white/[0.07] bg-night-800 p-5 shadow-card sm:p-6">
          <h2 className="text-lg font-bold text-moon sm:text-xl">Your BoloLine number</h2>
          {bololine ? (
            <>
              <p className="mt-2 text-[clamp(1.5rem,4vw,2rem)] font-extrabold tracking-tight text-moon">
                {formatCaller(bololine)}
              </p>
              <p className="mt-1 text-sm leading-relaxed text-mist">
                This is the number that answers for {viewer.businessName ?? "your business"}. Callers never dial it
                directly; their calls reach it through forwarding.
              </p>
              {testedAt ? (
                <div className="mt-4">
                  <Notice tone="success">
                    Forwarding test completed on {formatCallTime(testedAt, viewer.businessTimezone)}. A test call reached
                    the assistant.
                  </Notice>
                </div>
              ) : (
                <p className="mt-3 text-sm text-haze">Forwarding test: not completed yet.</p>
              )}
            </>
          ) : (
            <p className="mt-2 text-sm leading-relaxed text-mist">
              No BoloLine number is assigned yet. The BoloLine team will add it during setup. You can still read the
              forwarding steps below.
            </p>
          )}
        </section>

        <section aria-labelledby="forwarding-steps-title" className="space-y-4">
          <div>
            <h2 id="forwarding-steps-title" className="text-lg font-bold text-moon sm:text-xl">
              Turn on call forwarding
            </h2>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-mist">
              Pick your carrier below and follow the steps. Forwarding sends calls to BoloLine only when you do not
              answer (or the line is busy). Your phone rings first, so you never lose a call you can pick up. Codes
              were checked in December 2026; if one does not work, check your carrier&apos;s support page before
              trying anything else.
            </p>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {guides.map((guide) => (
              <article key={guide.id} className="rounded-card border border-white/[0.07] bg-night-900/70 p-5">
                <h3 className="text-base font-bold text-moon">{guide.name}</h3>
                <p className="mt-1 text-sm leading-relaxed text-mist">{guide.summary}</p>
                <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-mist">
                  {guide.steps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
                {guide.codes.length > 0 && (
                  <div className="mt-4 space-y-3">
                    {guide.codes.map((item) => (
                      <div key={item.label} className="rounded-xl border border-white/10 bg-night-950/70 p-3">
                        <p className="text-xs font-semibold uppercase tracking-wider text-haze">{item.label}</p>
                        <p className="mt-1.5 select-all break-all font-mono text-[15px] font-semibold text-glow-teal-soft">
                          {item.activate}
                        </p>
                        {item.cancel && (
                          <p className="mt-1 text-sm text-mist">
                            To turn off: <span className="select-all font-mono text-moon">{item.cancel}</span>
                          </p>
                        )}
                        {item.note && <p className="mt-1.5 text-xs leading-relaxed text-haze">{item.note}</p>}
                      </div>
                    ))}
                  </div>
                )}
                <p className="mt-4 text-xs text-haze">
                  Source:{" "}
                  <a href={guide.source.url} target="_blank" rel="noopener noreferrer" className="link-glow">
                    {guide.source.label}
                  </a>
                </p>
              </article>
            ))}
          </div>
        </section>

        <section className="rounded-card border border-white/[0.07] bg-night-800 p-5 shadow-card sm:p-6">
          <h2 className="text-lg font-bold text-moon sm:text-xl">Test forwarding</h2>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-mist">
            Save your current business phone number, turn on forwarding for it, then place one test call. BoloLine
            calls your phone from the BoloLine number. Let it ring without answering: if forwarding works, your carrier
            sends the call to BoloLine and the assistant answers.
          </p>
          <div className="mt-5 grid gap-6 lg:grid-cols-2">
            <ForwardingNumberForm current={forwarding} />
            <div>
              {!bololine ? (
                <Notice tone="info">The test turns on after a BoloLine number is assigned to your business.</Notice>
              ) : !twilioReady ? (
                <Notice tone="info">
                  Test calls are off until the BoloLine phone number is connected to Twilio. The forwarding steps above
                  still work.
                </Notice>
              ) : (
                <>
                  <TestForwardingForm forwardingNumber={forwardingE164} disabled={!canDial} />
                  {!canDial && (
                    <div className="mt-3">
                      <Notice tone="warning">
                        For safety, the test can call only team phones on the allowlist right now. Save your number
                        above and ask the BoloLine team to add it to the allowlist.
                      </Notice>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
