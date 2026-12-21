"use client";

import { startTransition, useActionState, useState, type FormEvent } from "react";
import { inviteOwnerAction } from "@/lib/admin/actions";
import type { InviteOwnerState } from "@/lib/dashboard/action-types";
import { Notice, btnPrimary, btnSecondary, inputClass, labelClass } from "@/components/dashboard/ui";

const initialState: InviteOwnerState = { status: "idle" };

export function InviteOwnerForm({ businessId }: { businessId: string }) {
  const [state, formAction, pending] = useActionState(inviteOwnerAction, initialState);
  const [copied, setCopied] = useState(false);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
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
    <div className="space-y-4">
      <form action={formAction} onSubmit={onSubmit} noValidate className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <input type="hidden" name="businessId" value={businessId} />
        <div className="min-w-0 flex-1">
          <label htmlFor={`invite-email-${businessId}`} className={labelClass}>
            Owner email
          </label>
          <input
            id={`invite-email-${businessId}`}
            name="email"
            type="email"
            inputMode="email"
            autoComplete="off"
            required
            placeholder="owner@example.com"
            className={inputClass}
          />
        </div>
        <button type="submit" disabled={pending} className={btnPrimary}>
          {pending ? "Sending…" : "Send invite"}
        </button>
      </form>

      {state.status === "error" && <Notice tone="error">{state.message}</Notice>}
      {state.status === "sent" && (
        <Notice tone={state.emailed ? "success" : "warning"}>
          <p>{state.message}</p>
          {!state.emailed && (
            <>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <input
                  readOnly
                  value={state.inviteUrl}
                  aria-label="Owner invite link"
                  onFocus={(e) => e.currentTarget.select()}
                  className={`${inputClass} font-mono text-xs`}
                />
                <button
                  type="button"
                  onClick={() => copy(state.inviteUrl)}
                  className={`${btnSecondary} min-h-10 px-3.5 text-sm`}
                >
                  {copied ? "Copied" : "Copy link"}
                </button>
              </div>
              <p className="mt-2 text-xs leading-relaxed">
                The link signs the owner in once and works in any browser. Send it only to the owner.
              </p>
            </>
          )}
        </Notice>
      )}
    </div>
  );
}
