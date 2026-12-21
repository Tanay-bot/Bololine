"use client";

import { startTransition, useActionState, type FormEvent } from "react";
import { setRequestStatus } from "@/lib/dashboard/actions";
import type { RequestActionState } from "@/lib/dashboard/action-types";
import { btnDanger, btnPrimary, btnSecondary } from "./ui";

const initialState: RequestActionState = { status: "idle" };

/**
 * Inbox actions. Message -> Done. Booking or order -> Confirm / Decline.
 * Uses the onSubmit + startTransition pattern so the button that was pressed
 * is sent explicitly and the card updates when the action re-renders the page.
 */
export function RequestActions({ requestId, kind }: { requestId: string; kind: string }) {
  const [state, formAction, pending] = useActionState(setRequestStatus, initialState);
  const isMessage = kind === "message";

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    if (submitter?.name === "status" && submitter.value) data.set("status", submitter.value);
    startTransition(() => formAction(data));
  };

  return (
    <form action={formAction} onSubmit={onSubmit} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="requestId" value={requestId} />
      {isMessage ? (
        <button type="submit" name="status" value="done" disabled={pending} className={btnSecondary}>
          {pending ? "Saving…" : "Done"}
        </button>
      ) : (
        <>
          <button type="submit" name="status" value="confirmed" disabled={pending} className={btnPrimary}>
            {pending ? "Saving…" : "Confirm"}
          </button>
          <button type="submit" name="status" value="declined" disabled={pending} className={btnDanger}>
            Decline
          </button>
        </>
      )}
      {state.status === "error" && (
        <p role="alert" className="w-full text-sm text-glow-red-soft">
          {state.message}
        </p>
      )}
    </form>
  );
}
