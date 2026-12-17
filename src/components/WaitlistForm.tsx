"use client";

import { startTransition, useActionState, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { joinWaitlist } from "@/lib/waitlist-action";
import type { WaitlistState } from "@/lib/waitlist-schema";
import { BEST_TIMES, BUSINESS_TYPES, LANGUAGES } from "@/lib/options";

const initialState: WaitlistState = { status: "idle" };

// "?demo=1" (from the demo-line placeholder button) pre-ticks the demo box.
const noopSubscribe = () => () => {};
const demoInUrl = () => new URLSearchParams(window.location.search).get("demo") === "1";

const inputClass =
  "mt-1 block w-full rounded-xl border border-ink/20 bg-white px-3 py-3 text-base text-ink placeholder:text-ink/40 focus:border-teal-brand focus:outline-none focus:ring-2 focus:ring-teal-brand/30 aria-[invalid=true]:border-clay";

export function WaitlistForm({ source, defaultWantsDemo = false }: { source: string; defaultWantsDemo?: boolean }) {
  const [state, formAction, pending] = useActionState(joinWaitlist, initialState);
  const mountedAt = useRef(0);
  const urlWantsDemo = useSyncExternalStore(noopSubscribe, demoInUrl, () => false);
  const [demoChoice, setDemoChoice] = useState<boolean | null>(null);
  const wantsDemo = demoChoice ?? (defaultWantsDemo || urlWantsDemo);
  const thanksRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    mountedAt.current = Date.now();
  }, []);

  useEffect(() => {
    if (state.status === "success") thanksRef.current?.focus();
  }, [state.status]);

  if (state.status === "success") {
    return (
      <div
        ref={thanksRef}
        tabIndex={-1}
        role="status"
        className="rounded-3xl border-2 border-teal-brand bg-white p-8 text-center"
      >
        <p className="text-4xl" aria-hidden="true">
          🙏
        </p>
        <h3 className="mt-3 text-2xl font-extrabold">Thank you, {state.ownerName}!</h3>
        <p className="mt-2 text-lg text-ink-soft">
          You’re on the BoloLine list. Someone from our team will reach out soon to set up a time to visit.
        </p>
      </div>
    );
  }

  const err = state.status === "error" ? state.fieldErrors ?? {} : {};
  const field = (name: string) => ({
    name,
    id: `wl-${name}`,
    "aria-invalid": err[name] ? true : undefined,
    "aria-describedby": err[name] ? `wl-${name}-err` : undefined,
  });
  const errorText = (name: string) =>
    err[name] ? (
      <p id={`wl-${name}-err`} className="mt-1 text-sm font-medium text-clay">
        {err[name]}
      </p>
    ) : null;

  return (
    <form
      action={formAction}
      // With JavaScript, submit manually so React doesn't clear the fields when
      // the server sends back a validation error. Without JavaScript, the
      // plain form action above still works.
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        if (mountedAt.current) data.set("elapsed_ms", String(Date.now() - mountedAt.current));
        startTransition(() => formAction(data));
      }}
      className="space-y-5 rounded-3xl border border-ink/10 bg-white p-5 sm:p-8" noValidate>
      <input type="hidden" name="source" value={source} />
      {/* Spam trap: hidden from people, tempting to bots. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Website
          <input type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
        </label>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="wl-business_name" className="font-semibold">
            Business name
          </label>
          <input {...field("business_name")} required autoComplete="organization" className={inputClass} />
          {errorText("business_name")}
        </div>
        <div>
          <label htmlFor="wl-business_type" className="font-semibold">
            Business type
          </label>
          <select {...field("business_type")} required defaultValue="" className={inputClass}>
            <option value="" disabled>
              Choose one
            </option>
            {BUSINESS_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
          {errorText("business_type")}
        </div>
        <div>
          <label htmlFor="wl-owner_name" className="font-semibold">
            Your name
          </label>
          <input {...field("owner_name")} required autoComplete="name" className={inputClass} />
          {errorText("owner_name")}
        </div>
        <div>
          <label htmlFor="wl-phone" className="font-semibold">
            Phone
          </label>
          <input
            {...field("phone")}
            type="tel"
            inputMode="tel"
            required
            autoComplete="tel"
            placeholder="(281) 555-0123"
            className={inputClass}
          />
          {errorText("phone")}
        </div>
        <div>
          <label htmlFor="wl-email" className="font-semibold">
            Email <span className="font-normal text-ink-soft">(optional)</span>
          </label>
          <input {...field("email")} type="email" autoComplete="email" className={inputClass} />
          {errorText("email")}
        </div>
        <div>
          <label htmlFor="wl-best_time" className="font-semibold">
            Best time for us to visit
          </label>
          <select {...field("best_time")} defaultValue="" className={inputClass}>
            <option value="">No preference</option>
            {BEST_TIMES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
          {errorText("best_time")}
        </div>
      </div>

      <fieldset>
        <legend className="font-semibold">Languages your customers speak</legend>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {LANGUAGES.map((l) => (
            <label
              key={l.code}
              className="flex cursor-pointer items-center gap-2 rounded-xl border border-ink/15 px-3 py-3 has-[:checked]:border-teal-brand has-[:checked]:bg-teal-brand/5"
            >
              <input type="checkbox" name="languages" value={l.code} className="h-5 w-5 accent-teal-brand" />
              <span>{l.name}</span>
            </label>
          ))}
        </div>
        {errorText("languages")}
      </fieldset>

      <div>
        <label htmlFor="wl-note" className="font-semibold">
          Anything else? <span className="font-normal text-ink-soft">(optional)</span>
        </label>
        <textarea
          {...field("note")}
          rows={3}
          placeholder="e.g. We miss a lot of calls during the lunch rush."
          className={inputClass}
        />
        {errorText("note")}
      </div>

      <label className="flex cursor-pointer items-start gap-3">
        <input
          type="checkbox"
          name="wants_demo"
          checked={wantsDemo}
          onChange={(e) => setDemoChoice(e.target.checked)}
          className="mt-1 h-5 w-5 accent-teal-brand"
        />
        <span>I’d like an in-person demo at my business</span>
      </label>

      {state.status === "error" && (
        <p role="alert" className="rounded-xl bg-clay/10 px-4 py-3 font-medium text-clay">
          {state.message}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-full bg-teal-brand px-6 py-4 text-lg font-bold text-cream hover:bg-teal-deep disabled:opacity-60 sm:w-auto"
      >
        {pending ? "Sending…" : wantsDemo ? "Request my demo" : "Join the waitlist"}
      </button>
      <p className="text-sm text-ink-soft">
        We’ll only use this to contact you about BoloLine. No payment needed.
      </p>
    </form>
  );
}
