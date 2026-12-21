"use client";

import { startTransition, useActionState, useState, type FormEvent } from "react";
import { retryAgentSync, saveBusinessInfo } from "@/lib/dashboard/actions";
import type { SaveBusinessState, SyncRetryState } from "@/lib/dashboard/action-types";
import {
  DAY_KEYS,
  DAY_LABELS,
  daysFromHours,
  type DayFormMap,
} from "@/lib/dashboard/business-schema";
import { BUSINESS_TYPES, LANGUAGES, type LanguageCode } from "@/lib/options";
import {
  Notice,
  btnPrimary,
  btnQuiet,
  btnSecondary,
  checkClass,
  hintClass,
  inputClass,
  labelClass,
} from "./ui";

// Business info editor shared by /dashboard/business (owner) and
// /admin/businesses/[id] (team admin). Hours, FAQs and catalog items are kept
// in local state and posted as JSON in hidden fields; the other fields are
// plain inputs. Saving posts to the saveBusinessInfo Server Action.

export type EditorBusiness = {
  id: string;
  name: string;
  type: string;
  address: string | null;
  timezone: string;
  primary_language: string;
  offered_languages: string[];
  status?: string;
  plan?: string;
};

type CatalogRow = {
  name: string;
  description: string | null;
  price_cents: number | null;
  category: string | null;
  active: boolean;
};

type FaqRow = { q: string; a: string };
type CatalogItem = { name: string; description: string; price: string; category: string; active: boolean };

const saveInitial: SaveBusinessState = { status: "idle" };
const syncInitial: SyncRetryState = { status: "idle" };
const STATUS_CHOICES = [
  { value: "setup", label: "Setup (not live yet)" },
  { value: "live", label: "Live" },
  { value: "paused", label: "Paused" },
];
const PLAN_CHOICES = [
  { value: "founding", label: "Founding" },
  { value: "standard", label: "Standard" },
];

function centsToPrice(cents: number | null | undefined): string {
  if (typeof cents !== "number" || !Number.isFinite(cents) || cents < 0) return "";
  return (Math.round(cents) / 100).toFixed(2);
}

function initialFaqs(value: unknown): FaqRow[] {
  if (!Array.isArray(value)) return [];
  const out: FaqRow[] = [];
  for (const entry of value) {
    if (!entry || typeof entry !== "object") continue;
    const row = entry as Record<string, unknown>;
    const q = typeof row.q === "string" ? row.q : "";
    const a = typeof row.a === "string" ? row.a : "";
    if (q || a) out.push({ q, a });
  }
  return out;
}

function initialOffered(values: string[]): Set<LanguageCode> {
  const set = new Set<LanguageCode>(["en"]);
  for (const value of values) {
    const code = LANGUAGES.find((l) => l.code === value)?.code;
    if (code) set.add(code);
  }
  return set;
}

function initialPrimary(offered: Set<LanguageCode>, raw: string): LanguageCode {
  const nonEnglish = LANGUAGES.filter((l) => l.code !== "en" && offered.has(l.code));
  if (!nonEnglish.some((l) => l.code === raw)) return nonEnglish[0]?.code ?? "en";
  return raw as LanguageCode;
}

export function BusinessEditor({
  variant,
  business,
  knowledge,
  items,
  template,
}: {
  variant: "owner" | "admin";
  business: EditorBusiness;
  knowledge: { hours: unknown; faqs: unknown; notes: string | null };
  items: CatalogRow[];
  template: { catalogTitle: string; catalogCategories: string[]; tool: string } | null;
}) {
  const isAdmin = variant === "admin";
  const [days, setDays] = useState<DayFormMap>(() => daysFromHours(knowledge.hours));
  const [faqs, setFaqs] = useState<FaqRow[]>(() => initialFaqs(knowledge.faqs));
  const [catalog, setCatalog] = useState<CatalogItem[]>(() =>
    items.map((item) => ({
      name: item.name,
      description: item.description ?? "",
      price: centsToPrice(item.price_cents),
      category: item.category ?? "",
      active: item.active !== false,
    })),
  );
  const [offered, setOffered] = useState<Set<LanguageCode>>(() => initialOffered(business.offered_languages));
  const [primary, setPrimary] = useState<LanguageCode>(() =>
    initialPrimary(initialOffered(business.offered_languages), business.primary_language),
  );

  const [state, formAction, pending] = useActionState(saveBusinessInfo, saveInitial);
  const [retryState, retryAction, retrying] = useActionState(retryAgentSync, syncInitial);
  // The save result that the retry button belongs to; after a good retry its
  // warning is replaced by the success notice, but a later failed save shows again.
  const [retriedFor, setRetriedFor] = useState<SaveBusinessState | null>(null);
  const retryResolved = retryState.status === "ok" && retriedFor === state;

  const nonEnglish = LANGUAGES.filter((l) => l.code !== "en" && offered.has(l.code));

  const toggleLanguage = (code: LanguageCode, checked: boolean) => {
    if (code === "en") return;
    const next = new Set(offered);
    if (checked) next.add(code);
    else next.delete(code);
    setOffered(next);
    const remaining = LANGUAGES.filter((l) => l.code !== "en" && next.has(l.code));
    if (!remaining.some((l) => l.code === primary)) setPrimary(remaining[0]?.code ?? "en");
  };

  const setDay = (day: (typeof DAY_KEYS)[number], patch: Partial<DayFormMap[(typeof DAY_KEYS)[number]]>) => {
    setDays((prev) => ({ ...prev, [day]: { ...prev[day], ...patch } }));
  };

  const updateFaq = (index: number, patch: Partial<FaqRow>) => {
    setFaqs((prev) => prev.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  };

  const updateItem = (index: number, patch: Partial<CatalogItem>) => {
    setCatalog((prev) => prev.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  };

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => formAction(data));
  };

  const onRetry = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setRetriedFor(state);
    startTransition(() => retryAction(data));
  };

  const catalogTitle = template?.catalogTitle ?? "Catalog";
  const categories = template?.catalogCategories ?? [];
  const listId = `catalog-categories-${business.id}`;

  return (
    <div className="space-y-6">
      {state.status === "saved" && !retryResolved && (
        <Notice tone={state.synced ? "success" : state.retryable ? "warning" : "info"}>
          <p>{state.message}</p>
          {!state.synced && state.retryable && (
            <form action={retryAction} onSubmit={onRetry} className="mt-3">
              {isAdmin && <input type="hidden" name="businessId" value={business.id} />}
              <button type="submit" disabled={retrying} className={`${btnSecondary} min-h-10`}>
                {retrying ? "Retrying…" : "Retry voice sync"}
              </button>
            </form>
          )}
        </Notice>
      )}
      {state.status === "error" && <Notice tone="error">{state.message}</Notice>}
      {retryResolved && retryState.status === "ok" && <Notice tone="success">{retryState.message}</Notice>}
      {retryState.status === "error" && <Notice tone="error">{retryState.message}</Notice>}

      <form action={formAction} onSubmit={onSubmit} noValidate className="space-y-6">
        {isAdmin && <input type="hidden" name="businessId" value={business.id} />}
        <input type="hidden" name="hours" value={JSON.stringify(days)} />
        <input type="hidden" name="faqs" value={JSON.stringify(faqs)} />
        <input type="hidden" name="items" value={JSON.stringify(catalog)} />

        {/* Business details */}
        <section className="rounded-card border border-white/[0.07] bg-night-800 p-5 shadow-card sm:p-6">
          <h2 className="text-lg font-bold text-moon sm:text-xl">Business details</h2>
          <p className="mt-1 text-sm leading-relaxed text-mist">
            The assistant answers only from these facts. When something is missing, it says so and offers a message.
          </p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {isAdmin && (
              <>
                <div className="sm:col-span-2">
                  <label htmlFor="biz-name" className={labelClass}>
                    Business name
                  </label>
                  <input id="biz-name" name="name" defaultValue={business.name} maxLength={120} required className={inputClass} />
                </div>
                <div>
                  <label htmlFor="biz-type" className={labelClass}>
                    Business type
                  </label>
                  <select id="biz-type" name="type" defaultValue={business.type} className={inputClass}>
                    {BUSINESS_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="biz-status" className={labelClass}>
                      Status
                    </label>
                    <select id="biz-status" name="status" defaultValue={business.status ?? "setup"} className={inputClass}>
                      {STATUS_CHOICES.map((s) => (
                        <option key={s.value} value={s.value}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="biz-plan" className={labelClass}>
                      Plan
                    </label>
                    <select id="biz-plan" name="plan" defaultValue={business.plan ?? "founding"} className={inputClass}>
                      {PLAN_CHOICES.map((p) => (
                        <option key={p.value} value={p.value}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </>
            )}
            <div className="sm:col-span-2">
              <label htmlFor="biz-address" className={labelClass}>
                Address
              </label>
              <input
                id="biz-address"
                name="address"
                defaultValue={business.address ?? ""}
                maxLength={300}
                placeholder="1234 Main St, Sugar Land, TX 77479"
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="biz-notes" className={labelClass}>
                Notes for the assistant
              </label>
              <textarea
                id="biz-notes"
                name="notes"
                rows={3}
                defaultValue={knowledge.notes ?? ""}
                maxLength={2000}
                placeholder="For example: Phone orders are for pickup only. No delivery."
                className={inputClass}
              />
              <p className={hintClass}>Policies or facts that do not fit in a FAQ. The assistant may use them when it answers.</p>
            </div>
          </div>
        </section>

        {/* Hours */}
        <section className="rounded-card border border-white/[0.07] bg-night-800 p-5 shadow-card sm:p-6">
          <h2 className="text-lg font-bold text-moon sm:text-xl">Hours</h2>
          <p className="mt-1 text-sm leading-relaxed text-mist">
            Times are in {business.timezone.replace("_", " ")}. Check “Closed” for days you are not open.
          </p>
          <div className="mt-5 space-y-2.5">
            {DAY_KEYS.map((day) => {
              const row = days[day];
              return (
                <div key={day} className="grid grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-3 sm:grid-cols-[7rem_auto_auto_auto]">
                  <span className="text-sm font-semibold text-moon">{DAY_LABELS[day]}</span>
                  <div className="flex items-center gap-4">
                    <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-sm text-mist">
                      <input
                        type="checkbox"
                        checked={row.closed}
                        onChange={(e) => setDay(day, { closed: e.target.checked })}
                        className={checkClass}
                      />
                      Closed
                    </label>
                  </div>
                  <label className="flex items-center gap-2 text-sm text-mist">
                    <span className="sr-only">{DAY_LABELS[day]} opens at</span>
                    <span aria-hidden="true" className="hidden w-10 text-haze sm:inline">
                      Open
                    </span>
                    <input
                      type="time"
                      value={row.open}
                      disabled={row.closed}
                      onChange={(e) => setDay(day, { open: e.target.value })}
                      className={`${inputClass} w-[8.5rem]`}
                    />
                  </label>
                  <label className="flex items-center gap-2 text-sm text-mist">
                    <span className="sr-only">{DAY_LABELS[day]} closes at</span>
                    <span aria-hidden="true" className="hidden w-10 text-haze sm:inline">
                      Close
                    </span>
                    <input
                      type="time"
                      value={row.close}
                      disabled={row.closed}
                      onChange={(e) => setDay(day, { close: e.target.value })}
                      className={`${inputClass} w-[8.5rem]`}
                    />
                  </label>
                </div>
              );
            })}
          </div>
        </section>

        {/* Languages */}
        <section className="rounded-card border border-white/[0.07] bg-night-800 p-5 shadow-card sm:p-6">
          <h2 className="text-lg font-bold text-moon sm:text-xl">Languages</h2>
          <p className="mt-1 text-sm leading-relaxed text-mist">
            The assistant always starts in English and offers your main other language in the greeting. It switches
            when a caller speaks any language you offer.
          </p>
          <fieldset className="mt-5">
            <legend className={labelClass}>Languages the assistant speaks</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {LANGUAGES.map((lang) => {
                const fixed = lang.code === "en";
                return (
                  <label
                    key={lang.code}
                    className={`flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2 text-sm ${
                      offered.has(lang.code)
                        ? "border-glow-teal/30 bg-glow-teal/[0.07] text-moon"
                        : "border-white/10 bg-night-950/40 text-mist"
                    } ${fixed ? "opacity-80" : ""}`}
                  >
                    <input
                      type="checkbox"
                      name="offered_languages"
                      value={lang.code}
                      checked={offered.has(lang.code)}
                      disabled={fixed}
                      onChange={(e) => toggleLanguage(lang.code, e.target.checked)}
                      className={checkClass}
                    />
                    <span data-lang={lang.code}>
                      <span lang={lang.code} dir={lang.dir} className="font-semibold">
                        {lang.nativeName}
                      </span>
                      {lang.code !== "en" && <span className="ml-1.5 text-xs text-haze">{lang.name}</span>}
                    </span>
                  </label>
                );
              })}
            </div>
            {offered.has("en") && <input type="hidden" name="offered_languages" value="en" />}
            <p className={hintClass}>English is always on.</p>
          </fieldset>
          <div className="mt-4 max-w-sm">
            <label htmlFor="biz-primary" className={labelClass}>
              Main language offered in the greeting
            </label>
            <select
              id="biz-primary"
              name="primary_language"
              value={nonEnglish.length > 0 ? primary : "en"}
              disabled={nonEnglish.length === 0}
              onChange={(e) => setPrimary(e.target.value as LanguageCode)}
              className={inputClass}
            >
              {nonEnglish.length === 0 ? (
                <option value="en">English only</option>
              ) : (
                nonEnglish.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.name}
                  </option>
                ))
              )}
            </select>
          </div>
        </section>

        {/* FAQs */}
        <section className="rounded-card border border-white/[0.07] bg-night-800 p-5 shadow-card sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-moon sm:text-xl">FAQs</h2>
              <p className="mt-1 text-sm leading-relaxed text-mist">
                Questions callers often ask, with the exact answer the assistant should give. Keep answers short.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setFaqs((prev) => [...prev, { q: "", a: "" }])}
              className={btnSecondary}
            >
              Add question
            </button>
          </div>
          {faqs.length === 0 ? (
            <p className="mt-4 text-sm text-haze">No FAQs yet. Add one for the questions you hear most.</p>
          ) : (
            <div className="mt-5 space-y-4">
              {faqs.map((faq, index) => (
                <div key={index} className="rounded-2xl border border-white/[0.07] bg-night-900/60 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-haze">FAQ {index + 1}</span>
                    <button
                      type="button"
                      onClick={() => setFaqs((prev) => prev.filter((_, i) => i !== index))}
                      className={`${btnQuiet} min-h-9 px-2.5 text-xs`}
                    >
                      Remove
                    </button>
                  </div>
                  <div className="mt-2 space-y-3">
                    <div>
                      <label htmlFor={`faq-q-${index}`} className={labelClass}>
                        Question
                      </label>
                      <input
                        id={`faq-q-${index}`}
                        value={faq.q}
                        onChange={(e) => updateFaq(index, { q: e.target.value })}
                        maxLength={300}
                        placeholder="Do you have parking?"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor={`faq-a-${index}`} className={labelClass}>
                        Answer
                      </label>
                      <textarea
                        id={`faq-a-${index}`}
                        value={faq.a}
                        onChange={(e) => updateFaq(index, { a: e.target.value })}
                        rows={2}
                        maxLength={1000}
                        placeholder="Yes, there is a free lot in front."
                        className={inputClass}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Catalog */}
        <section className="rounded-card border border-white/[0.07] bg-night-800 p-5 shadow-card sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-moon sm:text-xl">{catalogTitle}</h2>
              <p className="mt-1 max-w-2xl text-sm leading-relaxed text-mist">
                Each item with its price. Inactive items are hidden from the assistant. Leave the price blank if it
                varies; the assistant will say the price is not listed.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setCatalog((prev) => [
                  ...prev,
                  { name: "", description: "", price: "", category: categories[0] ?? "", active: true },
                ])
              }
              className={btnSecondary}
            >
              Add item
            </button>
          </div>
          <datalist id={listId}>
            {categories.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
          {catalog.length === 0 ? (
            <p className="mt-4 text-sm text-haze">No items yet. Add your menu or services with prices.</p>
          ) : (
            <div className="mt-5 space-y-4">
              {catalog.map((item, index) => (
                <div key={index} className="rounded-2xl border border-white/[0.07] bg-night-900/60 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-haze">Item {index + 1}</span>
                    <div className="flex items-center gap-3">
                      <label className="inline-flex min-h-9 cursor-pointer items-center gap-2 text-sm text-mist">
                        <input
                          type="checkbox"
                          checked={item.active}
                          onChange={(e) => updateItem(index, { active: e.target.checked })}
                          className={checkClass}
                        />
                        Active
                      </label>
                      <button
                        type="button"
                        onClick={() => setCatalog((prev) => prev.filter((_, i) => i !== index))}
                        className={`${btnQuiet} min-h-9 px-2.5 text-xs`}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                  <div className="mt-2 grid gap-3 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_8rem]">
                    <div>
                      <label htmlFor={`item-name-${index}`} className={labelClass}>
                        Name
                      </label>
                      <input
                        id={`item-name-${index}`}
                        value={item.name}
                        onChange={(e) => updateItem(index, { name: e.target.value })}
                        maxLength={120}
                        placeholder="Butter Chicken"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor={`item-category-${index}`} className={labelClass}>
                        Category
                      </label>
                      <input
                        id={`item-category-${index}`}
                        value={item.category}
                        onChange={(e) => updateItem(index, { category: e.target.value })}
                        maxLength={80}
                        list={listId}
                        placeholder="Mains"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor={`item-price-${index}`} className={labelClass}>
                        Price ($)
                      </label>
                      <input
                        id={`item-price-${index}`}
                        value={item.price}
                        onChange={(e) => updateItem(index, { price: e.target.value })}
                        inputMode="decimal"
                        placeholder="14.99"
                        className={inputClass}
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label htmlFor={`item-desc-${index}`} className={labelClass}>
                        Description <span className="font-normal text-haze">(optional)</span>
                      </label>
                      <input
                        id={`item-desc-${index}`}
                        value={item.description}
                        onChange={(e) => updateItem(index, { description: e.target.value })}
                        maxLength={500}
                        placeholder="Creamy tomato curry with tender chicken"
                        className={inputClass}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <div className="sticky bottom-3 z-10 flex flex-wrap items-center gap-3 rounded-card border border-white/10 bg-night-900/95 p-3 shadow-float backdrop-blur">
          <button type="submit" disabled={pending} className={btnPrimary}>
            {pending ? "Saving…" : "Save changes"}
          </button>
          <p className="text-sm leading-relaxed text-mist">
            Saving updates your voice assistant. BoloLine uses the new facts on the next call.
          </p>
        </div>
      </form>
    </div>
  );
}
