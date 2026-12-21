"use client";

import { startTransition, useActionState, useState, type FormEvent } from "react";
import { sendLoginLink, type LoginState } from "@/lib/auth/actions";
import { btnPrimary, btnSecondary, inputClass, labelClass } from "@/components/dashboard/ui";

const initialState: LoginState = { status: "idle" };

/**
 * Email sign-in form. Posts to the sendLoginLink Server Action with the
 * onSubmit + startTransition pattern, so a validation error never clears the
 * typed email. Without JavaScript the plain form action still works.
 */
export function LoginForm({ next, initialNotice }: { next?: string; initialNotice?: string }) {
  const [state, formAction, pending] = useActionState(sendLoginLink, initialState);
  const [editing, setEditing] = useState(false);

  if (state.status === "sent" && !editing) {
    return (
      <div className="rounded-card border border-glow-teal/25 bg-night-800 p-5 shadow-card sm:p-6" role="status">
        <h2 className="text-xl font-bold text-moon">Check your email</h2>
        <p className="mt-2 text-[15px] leading-relaxed text-mist">
          We sent a sign-in link to <strong className="text-moon">{state.email}</strong>.
        </p>
        <p className="mt-2 text-sm leading-relaxed text-haze">
          Open the link in this browser to finish signing in. The link works once, and it expires in one hour. If you do
          not see the email, check your spam folder.
        </p>
        <button type="button" onClick={() => setEditing(true)} className={`${btnSecondary} mt-5`}>
          Use a different email
        </button>
      </div>
    );
  }

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setEditing(false);
    startTransition(() => formAction(data));
  };

  const errorText = state.status === "error" ? state.message : null;

  return (
    <form
      action={formAction}
      onSubmit={onSubmit}
      noValidate
      className="rounded-card border border-white/[0.07] bg-night-800 p-5 shadow-card sm:p-6"
    >
      {next && <input type="hidden" name="next" value={next} />}
      <label htmlFor="login-email" className={labelClass}>
        Email
      </label>
      <input
        id="login-email"
        name="email"
        type="email"
        inputMode="email"
        autoComplete="email"
        autoCapitalize="none"
        spellCheck={false}
        required
        placeholder="you@example.com"
        defaultValue={state.status === "error" ? state.email : ""}
        aria-invalid={errorText ? true : undefined}
        aria-describedby={errorText ? "login-error" : "login-hint"}
        className={inputClass}
      />
      <p id="login-hint" className="mt-2 text-sm leading-relaxed text-haze">
        Use the email the BoloLine team added for you. There is no password.
      </p>

      {initialNotice && state.status === "idle" && (
        <p role="status" className="mt-4 rounded-2xl border border-glow-amber/40 bg-glow-amber/10 px-4 py-3 text-sm leading-relaxed text-glow-amber-soft">
          {initialNotice}
        </p>
      )}
      {errorText && (
        <p id="login-error" role="alert" className="mt-4 rounded-2xl border border-glow-red/40 bg-glow-red/10 px-4 py-3 text-sm leading-relaxed text-glow-red-soft">
          {errorText}
        </p>
      )}

      <button type="submit" disabled={pending} className={`${btnPrimary} mt-5 w-full`}>
        {pending ? "Sending…" : "Email me a sign-in link"}
      </button>
    </form>
  );
}
