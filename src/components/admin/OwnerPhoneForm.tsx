"use client";

import { startTransition, useActionState, type FormEvent } from "react";
import { setOwnerPhone } from "@/lib/admin/actions";
import type { OwnerPhoneState } from "@/lib/dashboard/action-types";
import { Notice, btnSecondary, inputClass } from "@/components/dashboard/ui";

const initialState: OwnerPhoneState = { status: "idle" };

/** Admin form: the phone that gets owner alert texts for one owner. */
export function OwnerPhoneForm({
  businessId,
  ownerId,
  ownerLabel,
  phone,
}: {
  businessId: string;
  ownerId: string;
  ownerLabel: string;
  phone: string | null;
}) {
  const [state, formAction, pending] = useActionState(setOwnerPhone, initialState);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => formAction(data));
  };

  return (
    <div>
      <form action={formAction} onSubmit={onSubmit} noValidate className="flex flex-wrap items-center gap-2">
        <input type="hidden" name="businessId" value={businessId} />
        <input type="hidden" name="ownerId" value={ownerId} />
        <label htmlFor={`owner-phone-${ownerId}`} className="sr-only">
          Alert phone for {ownerLabel}
        </label>
        <input
          id={`owner-phone-${ownerId}`}
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="off"
          defaultValue={phone ?? ""}
          placeholder="(281) 555-0123"
          className={`${inputClass} min-h-10 w-52 py-1.5`}
        />
        <button type="submit" disabled={pending} className={`${btnSecondary} min-h-10 px-3.5 text-sm`}>
          {pending ? "Saving…" : "Save phone"}
        </button>
      </form>
      {state.status === "saved" && (
        <div className="mt-2">
          <Notice tone="success">{state.message}</Notice>
        </div>
      )}
      {state.status === "error" && (
        <div className="mt-2">
          <Notice tone="error">{state.message}</Notice>
        </div>
      )}
    </div>
  );
}
