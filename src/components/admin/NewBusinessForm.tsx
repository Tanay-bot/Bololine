"use client";

import Link from "next/link";
import { startTransition, useActionState, useState, type FormEvent } from "react";
import { createBusiness } from "@/lib/admin/actions";
import type { CreateBusinessState } from "@/lib/dashboard/action-types";
import { BUSINESS_TEMPLATES } from "@/lib/agent/templates";
import type { BusinessType } from "@/lib/agent/prompt";
import { BUSINESS_TYPES, formatUsPhone } from "@/lib/options";
import {
  Notice,
  btnPrimary,
  btnSecondary,
  hintClass,
  inputClass,
  labelClass,
} from "@/components/dashboard/ui";

const initialState: CreateBusinessState = { status: "idle" };

const TOOL_TEXT: Record<string, string> = {
  request_order: "Takes pickup order requests and sends them to the owner's inbox.",
  request_booking: "Takes booking requests and sends them to the owner's inbox.",
  take_message: "Takes messages for the owner.",
};

function CopyButton({ value, label = "Copy link" }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };
  return (
    <button type="button" onClick={copy} className={`${btnSecondary} min-h-10 px-3.5 text-sm`}>
      {copied ? "Copied" : label}
    </button>
  );
}

export function NewBusinessForm({ freePhones }: { freePhones: { id: string; e164Number: string }[] }) {
  const [type, setType] = useState<BusinessType>("restaurant");
  const [state, formAction, pending] = useActionState(createBusiness, initialState);
  // Which "created" result the admin already dismissed (Add another business).
  const [resetFrom, setResetFrom] = useState<CreateBusinessState | null>(null);
  const template = BUSINESS_TEMPLATES[type];

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => formAction(data));
  };

  if (state.status === "created" && state !== resetFrom) {
    return (
      <div className="space-y-4">
        <div className="rounded-card border border-glow-teal/30 bg-night-800 p-5 shadow-card sm:p-6" role="status">
          <h2 className="text-xl font-bold text-moon">{state.name} is created</h2>
          <p className="mt-2 text-sm leading-relaxed text-mist">
            Starter FAQs and notes are in place. Next: open the business to check the phone number, adjust hours and
            menu or services, and invite the owner.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Link href={`/admin/businesses/${state.businessId}`} className={btnPrimary}>
              Open business
            </Link>
            <button type="button" onClick={() => setResetFrom(state)} className={btnSecondary}>
              Add another business
            </button>
          </div>
        </div>

        {state.syncNotice && <Notice tone="warning">{state.syncNotice}</Notice>}
        {state.inviteNotice && (
          <Notice tone={state.inviteUrl ? "success" : "warning"}>
            <p>{state.inviteNotice}</p>
            {state.inviteUrl && (
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <input
                  readOnly
                  value={state.inviteUrl}
                  aria-label="Owner invite link"
                  onFocus={(e) => e.currentTarget.select()}
                  className={`${inputClass} font-mono text-xs`}
                />
                <CopyButton value={state.inviteUrl} />
              </div>
            )}
            {state.inviteUrl && (
              <p className="mt-2 text-xs leading-relaxed">
                The link signs the owner in once and works in any browser. Send it only to the owner.
              </p>
            )}
          </Notice>
        )}
      </div>
    );
  }

  return (
    <form
      action={formAction}
      onSubmit={onSubmit}
      noValidate
      className="space-y-6 rounded-card border border-white/[0.07] bg-night-800 p-5 shadow-card sm:p-6"
    >
      {state.status === "error" && <Notice tone="error">{state.message}</Notice>}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="new-biz-name" className={labelClass}>
            Business name
          </label>
          <input
            id="new-biz-name"
            name="name"
            required
            maxLength={120}
            placeholder="Spice Garden"
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="new-biz-type" className={labelClass}>
            Business type
          </label>
          <select
            id="new-biz-type"
            name="type"
            value={type}
            onChange={(e) => setType(e.target.value as BusinessType)}
            className={inputClass}
          >
            {BUSINESS_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="new-biz-address" className={labelClass}>
            Address
          </label>
          <input
            id="new-biz-address"
            name="address"
            maxLength={300}
            placeholder="1234 Main St, Sugar Land, TX 77479"
            className={inputClass}
          />
        </div>
      </div>

      <div className="rounded-2xl border border-white/[0.07] bg-night-900/60 p-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-haze">
          What the {template.label} starter includes
        </p>
        <ul className="mt-2 space-y-1.5 text-sm leading-relaxed text-mist">
          <li>
            <span className="font-semibold text-moon">Request type:</span> {TOOL_TEXT[template.tool]}
          </li>
          <li>
            <span className="font-semibold text-moon">{template.catalogTitle}:</span>{" "}
            {template.catalogCategories.join(", ")}
          </li>
          <li>
            <span className="font-semibold text-moon">Starter FAQs:</span> {template.defaultFaqs.length}. The team edits
            the answers with the owner later.
          </li>
          <li>
            <span className="font-semibold text-moon">Greeting:</span> {template.greetingStyle}
          </li>
        </ul>
        <p className="mt-2 text-xs leading-relaxed text-haze">
          All six languages and the founding plan are set by default. Change them on the business page.
        </p>
      </div>

      <fieldset className="space-y-4">
        <legend className="text-base font-bold text-moon">Phone number</legend>
        <div>
          <label htmlFor="new-biz-phone" className={labelClass}>
            Free number in the pool
          </label>
          <select id="new-biz-phone" name="phoneId" defaultValue="" className={inputClass} disabled={freePhones.length === 0}>
            <option value="">
              {freePhones.length === 0 ? "No free numbers — add one below" : "No number yet (assign later)"}
            </option>
            {freePhones.map((p) => (
              <option key={p.id} value={p.id}>
                {formatUsPhone(p.e164Number)}
              </option>
            ))}
          </select>
          <p className={hintClass}>Buy a number in Twilio first, then it can be picked here.</p>
        </div>
        <div>
          <label htmlFor="new-biz-new-phone" className={labelClass}>
            Or add a new number you bought
          </label>
          <input
            id="new-biz-new-phone"
            name="newPhone"
            type="tel"
            inputMode="tel"
            placeholder="(281) 555-0123"
            className={inputClass}
          />
          <p className={hintClass}>
            Use this only when you bought the number outside the pool. Pick a free number or type a new one, not both.
          </p>
        </div>
      </fieldset>

      <div>
        <label htmlFor="new-biz-owner" className={labelClass}>
          Owner email <span className="font-normal text-haze">(optional)</span>
        </label>
        <input
          id="new-biz-owner"
          name="ownerEmail"
          type="email"
          inputMode="email"
          autoComplete="off"
          placeholder="owner@example.com"
          className={inputClass}
        />
        <p className={hintClass}>
          If set, the owner gets an invite link right away. You can also invite owners later from the business page.
        </p>
      </div>

      <button type="submit" disabled={pending} className={btnPrimary}>
        {pending ? "Creating…" : "Create business"}
      </button>
    </form>
  );
}
