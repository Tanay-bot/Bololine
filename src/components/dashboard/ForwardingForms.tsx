"use client";

import { startTransition, useActionState, type FormEvent } from "react";
import { placeForwardingTest, saveForwardingNumber } from "@/lib/dashboard/actions";
import type { ForwardingState, ForwardingTestState } from "@/lib/dashboard/action-types";
import { Notice, btnPrimary, btnSecondary, inputClass, labelClass } from "./ui";

const saveInitial: ForwardingState = { status: "idle" };
const testInitial: ForwardingTestState = { status: "idle" };

/** Save the owner's current business number (the one callers dial today). */
export function ForwardingNumberForm({ current }: { current: string | null }) {
  const [state, formAction, pending] = useActionState(saveForwardingNumber, saveInitial);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => formAction(data));
  };

  return (
    <form action={formAction} onSubmit={onSubmit} noValidate className="space-y-3">
      <div>
        <label htmlFor="forwarding-number" className={labelClass}>
          Your current business phone number
        </label>
        <input
          id="forwarding-number"
          name="forwardingNumber"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          defaultValue={current ?? ""}
          placeholder="(281) 555-0123"
          className={inputClass}
          aria-describedby="forwarding-number-hint"
        />
        <p id="forwarding-number-hint" className="mt-1.5 text-sm leading-relaxed text-haze">
          The number your customers call today. Keep this number; calls you miss will forward to BoloLine.
        </p>
      </div>
      <button type="submit" disabled={pending} className={btnSecondary}>
        {pending ? "Saving…" : "Save number"}
      </button>
      {state.status === "saved" && <Notice tone="success">{state.message}</Notice>}
      {state.status === "error" && <Notice tone="error">{state.message}</Notice>}
    </form>
  );
}

/** Place one test call from the BoloLine number to the owner's phone. */
export function TestForwardingForm({
  forwardingNumber,
  disabled = false,
}: {
  forwardingNumber: string | null;
  disabled?: boolean;
}) {
  const [state, formAction, pending] = useActionState(placeForwardingTest, testInitial);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => formAction(data));
  };

  return (
    <form action={formAction} onSubmit={onSubmit} className="space-y-3">
      {forwardingNumber && <input type="hidden" name="forwardingNumber" value={forwardingNumber} />}
      <button type="submit" disabled={pending || disabled} className={btnPrimary}>
        {pending ? "Placing test call…" : "Test forwarding"}
      </button>
      <p className="text-sm leading-relaxed text-haze">
        BoloLine calls your business number once and rings your phone. Let it ring without answering. If forwarding
        works, your carrier sends the call back to BoloLine and the assistant answers. This page then marks the test as
        done. The test call costs a few cents.
      </p>
      {state.status === "placed" && <Notice tone="success">{state.message}</Notice>}
      {state.status === "error" && <Notice tone="error">{state.message}</Notice>}
    </form>
  );
}
