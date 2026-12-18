"use client";

import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type FormEvent,
} from "react";
import { joinWaitlist } from "@/lib/waitlist-action";
import type { WaitlistState } from "@/lib/waitlist-schema";
import { BEST_TIMES, BUSINESS_TYPES, LANGUAGES, type LanguageCode } from "@/lib/options";
import { BusinessIcon } from "@/components/conversion/BusinessIcons";
import s from "@/components/conversion/waitlist.module.css";

const initialState: WaitlistState = { status: "idle" };

// "?demo=1" (from the demo-line placeholder button) pre-ticks the demo box.
const noopSubscribe = () => () => {};
const demoInUrl = () => new URLSearchParams(window.location.search).get("demo") === "1";

/** The four things we need before we can call you back. */
const REQUIRED = 4;

type Live = { name: string; langs: LanguageCode[]; done: number };

function readLive(form: HTMLFormElement): Live {
  const v = (n: string) => {
    const el = form.elements.namedItem(n);
    return el && "value" in el ? String(el.value).trim() : "";
  };
  const langs = Array.from(form.querySelectorAll<HTMLInputElement>('input[name="languages"]:checked')).map(
    (i) => i.value as LanguageCode,
  );
  const phoneDigits = v("phone").replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
  const done =
    Number(!!v("business_name")) +
    Number(!!form.querySelector('input[name="business_type"]:checked')) +
    Number(!!v("owner_name")) +
    Number(phoneDigits.length === 10);
  return { name: v("business_name"), langs, done };
}

/**
 * The waitlist and demo-request form. Server logic lives in
 * src/lib/waitlist-action.ts; this file is the console it sits in.
 * Without JavaScript it is a plain form posting to the server action, and
 * every control is a real input (cards are radios, lights are checkboxes).
 */
export function WaitlistForm({ source, defaultWantsDemo = false }: { source: string; defaultWantsDemo?: boolean }) {
  const [state, formAction, pending] = useActionState(joinWaitlist, initialState);
  const mountedAt = useRef(0);
  const urlWantsDemo = useSyncExternalStore(noopSubscribe, demoInUrl, () => false);
  const [demoChoice, setDemoChoice] = useState<boolean | null>(null);
  const wantsDemo =
    demoChoice ?? (defaultWantsDemo || urlWantsDemo || (state.status === "error" && !!state.values?.wants_demo));
  const thanksRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [live, setLive] = useState<Live>({ name: "", langs: [], done: 0 });
  const [sentLangs, setSentLangs] = useState<LanguageCode[]>([]);

  useEffect(() => {
    mountedAt.current = Date.now();
  }, []);

  useEffect(() => {
    if (state.status === "success") {
      const el = thanksRef.current;
      el?.focus({ preventScroll: true });
      // scrollIntoView honours scroll-margin, so the call animation clears the sticky header.
      el?.scrollIntoView({ block: "start" });
    }
    // After a validation error, take the owner straight to the first field to fix.
    if (state.status === "error" && state.fieldErrors) {
      const bad = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
      (bad?.matches("input, textarea, select") ? bad : bad?.querySelector<HTMLElement>("input"))?.focus();
    }
  }, [state]);

  if (state.status === "success") {
    return <Thanks ref={thanksRef} name={state.ownerName} langs={sentLangs} demo={wantsDemo} />;
  }

  const err = state.status === "error" ? (state.fieldErrors ?? {}) : {};
  // Typed values sent back with an error. With JavaScript the inputs keep their
  // own values; without it, the page re-renders and these refill the form.
  const v = state.status === "error" ? state.values : undefined;
  const field = (name: string) => ({
    name,
    id: `wl-${name}`,
    "aria-invalid": err[name] ? true : undefined,
    "aria-describedby": err[name] ? `wl-${name}-err` : undefined,
  });
  const errorText = (name: string) =>
    err[name] ? (
      <p id={`wl-${name}-err`} className={s.error}>
        <span aria-hidden="true" className={s.errorIcon}>
          !
        </span>
        {err[name]}
      </p>
    ) : null;

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    if (mountedAt.current) data.set("elapsed_ms", String(Date.now() - mountedAt.current));
    setSentLangs(data.getAll("languages").filter((v): v is LanguageCode => typeof v === "string") as LanguageCode[]);
    startTransition(() => formAction(data));
  };

  const ready = live.done === REQUIRED;

  return (
    <form
      ref={formRef}
      action={formAction}
      // With JavaScript, submit manually so React doesn't clear the fields when
      // the server sends back a validation error. Without JavaScript, the
      // plain form action above still works.
      onSubmit={onSubmit}
      onChange={(e) => setLive(readLive(e.currentTarget))}
      onInput={(e) => setLive(readLive(e.currentTarget))}
      className={s.console}
      data-ready={ready || undefined}
      noValidate
    >
      <input type="hidden" name="source" value={source} />
      {/* Spam trap: hidden from people, tempting to bots. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Website
          <input type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
        </label>
      </div>

      {/* The line display: your business's name as you type it, the languages
          you light up, and a signal meter that fills as the form does. */}
      <div className={s.display} aria-hidden="true">
        <span className={s.displayLed} />
        <span className={s.displayText}>
          <span className={s.displayKicker}>{ready ? "Line ready" : "New line"}</span>
          <span className={s.displayName}>{live.name || "Your business"}</span>
        </span>
        <span className={s.displayLangs}>
          {LANGUAGES.map((l) => (
            <i key={l.code} data-lang={l.code} data-on={live.langs.includes(l.code) || undefined} />
          ))}
        </span>
        <span className={s.signal} style={{ "--done": live.done } as CSSProperties}>
          {Array.from({ length: REQUIRED }, (_, i) => (
            <i key={i} data-on={i < live.done || undefined} />
          ))}
        </span>
      </div>

      {/* 01 — the business */}
      <fieldset className={`${s.step} ${s.step1}`}>
        <legend className={s.stepHead}>
          <span className={s.stepNum}>
            <span>01</span>
          </span>
          <span className={s.stepTitle}>Your business</span>
        </legend>

        <div className={s.field}>
          <label htmlFor="wl-business_name" className={s.label}>
            Business name
          </label>
          <input
            {...field("business_name")}
            required
            defaultValue={v?.business_name}
            autoComplete="organization"
            placeholder="e.g. Spice Garden"
            className={s.input}
          />
          {errorText("business_name")}
        </div>

        <fieldset className={s.field}>
          <legend id="wl-business_type-label" className={s.label}>
            Business type
          </legend>
          <div
            role="radiogroup"
            aria-labelledby="wl-business_type-label"
            aria-required="true"
            aria-invalid={err.business_type ? true : undefined}
            aria-describedby={err.business_type ? "wl-business_type-err" : undefined}
            className={s.types}
          >
            {BUSINESS_TYPES.map((t, i) => (
              <label key={t.value} className={s.type} style={{ "--i": i } as CSSProperties}>
                <input
                  type="radio"
                  name="business_type"
                  value={t.value}
                  required
                  defaultChecked={v?.business_type === t.value}
                  id={i === 0 ? "wl-business_type" : undefined}
                  className={s.srInput}
                />
                <span className={s.typeCheck} aria-hidden="true">
                  <svg viewBox="0 0 16 16">
                    <path d="M3.5 8.5 6.5 11.5 12.5 5" />
                  </svg>
                </span>
                <BusinessIcon type={t.value} className={s.typeIcon} />
                <span className={s.typeLabel}>{t.label}</span>
              </label>
            ))}
          </div>
          {errorText("business_type")}
        </fieldset>
      </fieldset>

      {/* 02 — the languages, as six switchboard lights */}
      <fieldset className={`${s.step} ${s.step2}`}>
        <legend className={s.stepHead}>
          <span className={s.stepNum}>
            <span>02</span>
          </span>
          <span className={s.stepTitle}>Your callers</span>
        </legend>
        <fieldset
          className={s.field}
          aria-describedby={err.languages ? "wl-languages-err" : "wl-languages-hint"}
        >
          <legend className={s.label}>Languages your customers speak</legend>
          <p id="wl-languages-hint" className={s.hint}>
            Tap every one you hear at your counter.
          </p>
          <div className={s.board}>
            {LANGUAGES.map((l, i) => (
              <label key={l.code} data-lang={l.code} className={s.jack}>
                <input
                  type="checkbox"
                  name="languages"
                  value={l.code}
                  defaultChecked={v?.languages.includes(l.code)}
                  aria-invalid={err.languages ? true : undefined}
                  className={s.srInput}
                />
                <span className={s.lamp} aria-hidden="true" />
                <span className={s.jackText}>
                  <span lang={l.code} dir={l.dir} className={s.jackNative}>
                    {l.nativeName}
                  </span>
                  {l.code !== "en" && <span className={s.jackEn}>{l.name}</span>}
                </span>
                <span className={s.jackCh} aria-hidden="true">
                  L{i + 1}
                </span>
              </label>
            ))}
          </div>
          {errorText("languages")}
        </fieldset>
      </fieldset>

      {/* 03 — how to reach you */}
      <fieldset className={`${s.step} ${s.step3}`}>
        <legend className={s.stepHead}>
          <span className={s.stepNum}>
            <span>03</span>
          </span>
          <span className={s.stepTitle}>How we reach you</span>
        </legend>
        <div className={s.grid2}>
          <div className={s.field}>
            <label htmlFor="wl-owner_name" className={s.label}>
              Your name
            </label>
            <input {...field("owner_name")} required defaultValue={v?.owner_name} autoComplete="name" className={s.input} />
            {errorText("owner_name")}
          </div>
          <div className={s.field}>
            <label htmlFor="wl-phone" className={s.label}>
              Phone
            </label>
            <input
              {...field("phone")}
              type="tel"
              inputMode="tel"
              required
              defaultValue={v?.phone}
              pattern="[^0-9]*(?:[0-9][^0-9]*){10,11}"
              autoComplete="tel"
              placeholder="(281) 555-0123"
              className={s.input}
            />
            {errorText("phone")}
          </div>
        </div>
        <div className={s.field}>
          <label htmlFor="wl-email" className={s.label}>
            Email <span className={s.optional}>(optional)</span>
          </label>
          <input {...field("email")} type="email" defaultValue={v?.email} autoComplete="email" className={s.input} />
          {errorText("email")}
        </div>
      </fieldset>

      {/* 04 — the visit */}
      <fieldset className={`${s.step} ${s.step4}`}>
        <legend className={s.stepHead}>
          <span className={s.stepNum}>
            <span>04</span>
          </span>
          <span className={s.stepTitle}>The visit</span>
        </legend>
        <fieldset className={s.field}>
          <legend id="wl-best_time-label" className={s.label}>
            Best time for us to visit
          </legend>
          <div
            role="radiogroup"
            aria-labelledby="wl-best_time-label"
            aria-invalid={err.best_time ? true : undefined}
            aria-describedby={err.best_time ? "wl-best_time-err" : undefined}
            className={s.times}
          >
            <label className={s.time}>
              <input
                type="radio"
                name="best_time"
                value=""
                defaultChecked={!v?.best_time}
                id="wl-best_time"
                className={s.srInput}
              />
              <span>No preference</span>
            </label>
            {BEST_TIMES.map((t) => (
              <label key={t.value} className={s.time}>
                <input
                  type="radio"
                  name="best_time"
                  value={t.value}
                  defaultChecked={v?.best_time === t.value}
                  className={s.srInput}
                />
                <span>{t.label}</span>
              </label>
            ))}
          </div>
          {errorText("best_time")}
        </fieldset>

        <div className={s.field}>
          <label htmlFor="wl-note" className={s.label}>
            Anything else? <span className={s.optional}>(optional)</span>
          </label>
          <textarea
            {...field("note")}
            rows={3}
            defaultValue={v?.note}
            placeholder="e.g. We miss a lot of calls during the lunch rush."
            className={`${s.input} ${s.textarea}`}
          />
          {errorText("note")}
        </div>

        <label className={s.toggle}>
          <input
            type="checkbox"
            name="wants_demo"
            checked={wantsDemo}
            onChange={(e) => setDemoChoice(e.target.checked)}
            className={s.srInput}
          />
          <span className={s.toggleTrack} aria-hidden="true">
            <span className={s.toggleThumb} />
          </span>
          <span className={s.toggleText}>
            <span className={s.toggleMain}>I’d like an in-person demo at my business</span>
            <span className={s.toggleSub}>We come to you and show it working, live.</span>
          </span>
        </label>
      </fieldset>

      {state.status === "error" && (
        <p role="alert" className={s.alert}>
          <span aria-hidden="true" className={s.alertDot} />
          {state.message}
        </p>
      )}

      <div className={s.send}>
        <button type="submit" disabled={pending} className={s.submit} data-pending={pending || undefined}>
          <span className={s.submitIcon} aria-hidden="true">
            <span className={s.submitRing} />
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z" />
            </svg>
          </span>
          <span className={s.submitText}>
            {pending ? "Sending…" : wantsDemo ? "Request my demo" : "Join the waitlist"}
          </span>
          <span className={s.submitArrow} aria-hidden="true">
            →
          </span>
        </button>
        <p className={s.fine}>We’ll only use this to contact you about BoloLine. No payment needed.</p>
      </div>
    </form>
  );
}

/** The thank-you moment: the call connects. */
function Thanks({
  ref,
  name,
  langs,
  demo,
}: {
  ref: React.Ref<HTMLDivElement>;
  name: string;
  langs: LanguageCode[];
  demo: boolean;
}) {
  const lit = LANGUAGES.filter((l) => langs.includes(l.code));
  return (
    <div ref={ref} tabIndex={-1} role="status" className={s.thanks}>
      <div className={s.answer} aria-hidden="true">
        <span className={s.burst}>
          {Array.from({ length: 18 }, (_, i) => (
            <i
              key={i}
              data-lang={LANGUAGES[i % 6].code}
              style={{ "--a": `${i * 20 + (i % 2) * 9}deg`, "--d": `${84 + (i % 3) * 26}px` } as CSSProperties}
            />
          ))}
        </span>
        <span className={s.answerRing} />
        <span className={s.answerRing} />
        <span className={s.answerDisc}>
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z" />
          </svg>
        </span>
      </div>

      <p className={s.answerState} aria-hidden="true">
        <span className={s.stateRing}>Ringing…</span>
        <span className={s.stateLive}>
          <i /> Call answered
        </span>
      </p>

      <span className={s.wave} aria-hidden="true">
        {Array.from({ length: 24 }, (_, i) => (
          <i key={i} style={{ "--i": i, "--h": `${30 + ((i * 37) % 70)}%` } as CSSProperties} />
        ))}
      </span>

      <h3 className={s.thanksTitle}>
        Thank you, <em>{name}</em>!
      </h3>
      <p className={s.thanksBody}>
        You’re on the BoloLine list. Someone from our team will reach out soon to set up a time to visit.
      </p>

      {lit.length > 0 && (
        <div className={s.thanksLangs}>
          <p className={s.thanksKicker}>Lines you lit up</p>
          <ul className={s.thanksChips}>
            {lit.map((l) => (
              <li key={l.code} data-lang={l.code}>
                <i aria-hidden="true" />
                <span lang={l.code} dir={l.dir}>
                  {l.nativeName}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <ol className={s.thanksNext}>
        <li data-now>
          <span className={s.nextNum} aria-hidden="true">
            1
          </span>
          <span>
            <strong>Next:</strong> we call or text you to pick a time.
          </span>
        </li>
        <li>
          <span className={s.nextNum} aria-hidden="true">
            2
          </span>
          <span>{demo ? "We visit and show you a live demo." : "We visit and show you a live demo, if you’d like one."}</span>
        </li>
        <li>
          <span className={s.nextNum} aria-hidden="true">
            3
          </span>
          <span>If you like it, we set it up that day.</span>
        </li>
      </ol>
    </div>
  );
}
