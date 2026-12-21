"use client";

import { startTransition, useActionState, type FormEvent } from "react";
import { retryAgentSync } from "@/lib/dashboard/actions";
import type { SyncRetryState } from "@/lib/dashboard/action-types";
import { Notice, btnSecondary } from "@/components/dashboard/ui";

const initialState: SyncRetryState = { status: "idle" };

/** Rebuilds the voice agent from the saved business info (admin only). */
export function SyncAgentButton({ businessId }: { businessId: string }) {
  const [state, formAction, pending] = useActionState(retryAgentSync, initialState);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => formAction(data));
  };

  return (
    <div className="space-y-3">
      <form action={formAction} onSubmit={onSubmit}>
        <input type="hidden" name="businessId" value={businessId} />
        <button type="submit" disabled={pending} className={btnSecondary}>
          {pending ? "Syncing…" : "Sync voice agent now"}
        </button>
      </form>
      {state.status === "ok" && <Notice tone="success">{state.message}</Notice>}
      {state.status === "error" && <Notice tone="error">{state.message}</Notice>}
    </div>
  );
}
