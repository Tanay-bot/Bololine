"use client";

import { startTransition, useActionState, type FormEvent } from "react";
import { updateLeadStatus } from "@/lib/admin/actions";
import type { LeadStatusState } from "@/lib/dashboard/action-types";
import { LEAD_STATUSES } from "@/lib/admin/leads";
import { btnSecondary, inputClass } from "@/components/dashboard/ui";

const initialState: LeadStatusState = { status: "idle" };

export function LeadStatusForm({ leadId, status }: { leadId: string; status: string }) {
  const [state, formAction, pending] = useActionState(updateLeadStatus, initialState);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => formAction(data));
  };

  return (
    <form action={formAction} onSubmit={onSubmit} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="leadId" value={leadId} />
      <label htmlFor={`lead-status-${leadId}`} className="sr-only">
        Lead status
      </label>
      <select
        id={`lead-status-${leadId}`}
        name="status"
        defaultValue={status}
        className={`${inputClass} min-h-10 w-auto py-1.5 text-sm`}
      >
        {LEAD_STATUSES.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
      </select>
      <button type="submit" disabled={pending} className={`${btnSecondary} min-h-10 px-3.5 text-sm`}>
        {pending ? "Saving…" : "Save"}
      </button>
      {state.status === "saved" && (
        <span role="status" className="text-xs font-semibold text-glow-teal-soft">
          Saved
        </span>
      )}
      {state.status === "error" && (
        <span role="alert" className="basis-full text-xs text-glow-red-soft">
          {state.message}
        </span>
      )}
    </form>
  );
}
