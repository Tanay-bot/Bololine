"use client";

import { startTransition, useActionState, useState, type FormEvent } from "react";
import { createSignInLinkAction } from "@/lib/admin/actions";
import type { SignInLinkState } from "@/lib/dashboard/action-types";
import { Notice, btnSecondary, inputClass } from "@/components/dashboard/ui";

const initialState: SignInLinkState = { status: "idle" };

/**
 * Admin button: create a fresh one-time sign-in link for an owner. Works
 * without Supabase email (the link is generated with the admin API).
 */
export function OwnerSignInLinkForm({
  businessId,
  email,
  ownerLabel,
}: {
  businessId: string;
  email: string;
  ownerLabel: string;
}) {
  const [state, formAction, pending] = useActionState(createSignInLinkAction, initialState);
  const [copied, setCopied] = useState(false);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setCopied(false);
    startTransition(() => formAction(data));
  };

  const copy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="mt-3">
      <form action={formAction} onSubmit={onSubmit}>
        <input type="hidden" name="businessId" value={businessId} />
        <input type="hidden" name="email" value={email} />
        <button type="submit" disabled={pending} className={`${btnSecondary} min-h-10 px-3.5 text-sm`}>
          {pending ? "Creating link…" : "New sign-in link"}
        </button>
      </form>
      {state.status === "error" && (
        <div className="mt-2">
          <Notice tone="error">{state.message}</Notice>
        </div>
      )}
      {state.status === "link" && (
        <div className="mt-2">
          <Notice tone={state.emailed ? "success" : "warning"}>
            <p>{state.message}</p>
            {!state.emailed && (
              <>
                <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                  <input
                    readOnly
                    value={state.url}
                    aria-label={`Sign-in link for ${ownerLabel}`}
                    onFocus={(e) => e.currentTarget.select()}
                    className={`${inputClass} font-mono text-xs`}
                  />
                  <button
                    type="button"
                    onClick={() => copy(state.url)}
                    className={`${btnSecondary} min-h-10 px-3.5 text-sm`}
                  >
                    {copied ? "Copied" : "Copy link"}
                  </button>
                </div>
                <p className="mt-2 text-xs leading-relaxed">
                  The link signs {ownerLabel} in once. It works in any browser and expires in one hour. Send it only to
                  them.
                </p>
              </>
            )}
          </Notice>
        </div>
      )}
    </div>
  );
}
