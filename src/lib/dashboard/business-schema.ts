// Parses and validates the business info editor form (task M3.3). Hours,
// FAQs and catalog items arrive as JSON in hidden fields; the other fields are
// plain form inputs. Every rule mirrors the database checks and the prompt
// builder (src/lib/agent/prompt.ts).

import { BUSINESS_TYPES, LANGUAGES, type LanguageCode } from "../options";

export const DAY_KEYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
export type DayKey = (typeof DAY_KEYS)[number];

export const DAY_LABELS: Record<DayKey, string> = {
  mon: "Monday",
  tue: "Tuesday",
  wed: "Wednesday",
  thu: "Thursday",
  fri: "Friday",
  sat: "Saturday",
  sun: "Sunday",
};

const TIME_RE = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const LANGUAGE_SET = new Set<string>(LANGUAGES.map((l) => l.code));
const STATUSES = ["setup", "live", "paused"] as const;
const PLANS = ["founding", "standard"] as const;
const TYPE_VALUES = new Set<string>(BUSINESS_TYPES.map((t) => t.value));

export type DayForm = { closed: boolean; open: string; close: string };
export type DayFormMap = Record<DayKey, DayForm>;
export type FaqFormItem = { q: string; a: string };
export type CatalogFormItem = {
  name: string;
  description: string | null;
  price_cents: number | null;
  category: string | null;
  active: boolean;
};
export type HoursRanges = Record<string, [string, string][]>;

export type BusinessFormPayload = {
  /** Admin only. */
  name?: string;
  /** Admin only. */
  type?: string;
  /** Admin only. */
  status?: string;
  /** Admin only. */
  plan?: string;
  address: string | null;
  notes: string | null;
  offered_languages: LanguageCode[];
  primary_language: LanguageCode;
  hours: HoursRanges;
  faqs: FaqFormItem[];
  items: CatalogFormItem[];
};

export type ParseResult<T> = { ok: true; value: T } | { ok: false; message: string };

type Result<T> = ParseResult<T>;

function emptyDay(): DayForm {
  return { closed: true, open: "09:00", close: "17:00" };
}

/** Editor state from the saved jsonb hours: first time range per day, closed when empty. */
export function daysFromHours(hours: unknown): DayFormMap {
  const record =
    hours && typeof hours === "object" && !Array.isArray(hours) ? (hours as Record<string, unknown>) : {};
  const out = {} as DayFormMap;
  for (const day of DAY_KEYS) {
    const ranges = Array.isArray(record[day]) ? (record[day] as unknown[]) : [];
    const first = Array.isArray(ranges[0]) ? (ranges[0] as unknown[]) : null;
    const open = first && typeof first[0] === "string" ? first[0] : "";
    const close = first && typeof first[1] === "string" ? first[1] : "";
    out[day] = TIME_RE.test(open) && TIME_RE.test(close) ? { closed: false, open, close } : emptyDay();
  }
  return out;
}

/** Parse the hidden "hours" JSON from the editor into editor state and jsonb hours. */
export function parseHoursField(raw: unknown): Result<{ days: DayFormMap; hours: HoursRanges }> {
  let parsed: unknown;
  try {
    parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
  } catch {
    return { ok: false, message: "The hours could not be read. Reload the page and try again." };
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return { ok: false, message: "The hours could not be read. Reload the page and try again." };
  }
  const input = parsed as Record<string, unknown>;
  const days = {} as DayFormMap;
  const hours: HoursRanges = {};

  for (const day of DAY_KEYS) {
    const entry = input[day];
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      return { ok: false, message: `Enter the hours for ${DAY_LABELS[day]}, or mark it closed.` };
    }
    const row = entry as Record<string, unknown>;
    const closed = row.closed === true;
    if (closed) {
      days[day] = { closed: true, open: TIME_RE.test(String(row.open)) ? String(row.open) : "09:00", close: TIME_RE.test(String(row.close)) ? String(row.close) : "17:00" };
      hours[day] = [];
      continue;
    }
    const open = typeof row.open === "string" ? row.open.trim() : "";
    const close = typeof row.close === "string" ? row.close.trim() : "";
    if (!TIME_RE.test(open) || !TIME_RE.test(close)) {
      return { ok: false, message: `${DAY_LABELS[day]}: enter an open time and a close time, like 11:00 and 22:00.` };
    }
    if (open >= close) {
      return { ok: false, message: `${DAY_LABELS[day]}: the close time must be after the open time.` };
    }
    days[day] = { closed: false, open, close };
    hours[day] = [[open, close]];
  }
  return { ok: true, value: { days, hours } };
}

/** Parse the hidden "faqs" JSON. Empty rows (both fields blank) are dropped. */
export function parseFaqsField(raw: unknown): Result<FaqFormItem[]> {
  let parsed: unknown;
  try {
    parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
  } catch {
    return { ok: false, message: "The FAQs could not be read. Reload the page and try again." };
  }
  if (!Array.isArray(parsed)) return { ok: false, message: "The FAQs could not be read. Reload the page and try again." };
  if (parsed.length > 50) return { ok: false, message: "Keep it to 50 FAQs or fewer." };
  const faqs: FaqFormItem[] = [];
  for (const entry of parsed) {
    if (!entry || typeof entry !== "object") continue;
    const row = entry as Record<string, unknown>;
    const q = typeof row.q === "string" ? row.q.trim() : "";
    const a = typeof row.a === "string" ? row.a.trim() : "";
    if (!q && !a) continue;
    if (!q || !a) return { ok: false, message: "Every FAQ needs both a question and an answer." };
    if (q.length > 300) return { ok: false, message: "Keep each FAQ question to 300 characters or fewer." };
    if (a.length > 1000) return { ok: false, message: "Keep each FAQ answer to 1,000 characters or fewer." };
    faqs.push({ q, a });
  }
  return { ok: true, value: faqs };
}

/** "14.99" / "$14.99" / "14" / "14." -> cents. Blank -> null. Invalid -> "invalid". */
export function parsePriceDollars(raw: unknown): number | null | "invalid" {
  if (typeof raw === "number") {
    if (!Number.isFinite(raw) || raw < 0 || raw > 99999) return "invalid";
    return Math.round(raw * 100);
  }
  if (typeof raw !== "string") return "invalid";
  const cleaned = raw.trim().replace(/^\$/, "").replace(/,/g, "").trim();
  if (!cleaned) return null;
  const match = /^(\d{1,5})(?:\.(\d{0,2}))?$/.exec(cleaned);
  if (!match) return "invalid";
  const dollars = Number(match[1]);
  const cents = Number((match[2] ?? "").padEnd(2, "0") || "0");
  return dollars * 100 + cents;
}

/** Parse the hidden "items" JSON from the catalog editor. */
export function parseCatalogField(raw: unknown): Result<CatalogFormItem[]> {
  let parsed: unknown;
  try {
    parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
  } catch {
    return { ok: false, message: "The catalog could not be read. Reload the page and try again." };
  }
  if (!Array.isArray(parsed)) return { ok: false, message: "The catalog could not be read. Reload the page and try again." };
  if (parsed.length > 200) return { ok: false, message: "Keep it to 200 catalog items or fewer." };
  const items: CatalogFormItem[] = [];
  for (const entry of parsed) {
    if (!entry || typeof entry !== "object") continue;
    const row = entry as Record<string, unknown>;
    const name = typeof row.name === "string" ? row.name.trim() : "";
    if (!name) return { ok: false, message: "Every catalog item needs a name. Remove blank rows, or add a name." };
    if (name.length > 120) return { ok: false, message: "Keep each item name to 120 characters or fewer." };
    const description = typeof row.description === "string" && row.description.trim() ? row.description.trim().slice(0, 500) : null;
    const category = typeof row.category === "string" && row.category.trim() ? row.category.trim().slice(0, 80) : null;
    const price = parsePriceDollars(row.price);
    if (price === "invalid") {
      return { ok: false, message: `Enter the price for “${name}” as dollars and cents, like 14.99, or leave it blank.` };
    }
    items.push({ name, description, price_cents: price, category, active: row.active !== false });
  }
  return { ok: true, value: items };
}

/**
 * Offered languages always include English. The primary language (offered in
 * the greeting) must be one of the offered non-English languages; when none is
 * offered, it becomes "en".
 */
export function parseLanguages(
  offeredRaw: unknown,
  primaryRaw: unknown,
): Result<{ offered_languages: LanguageCode[]; primary_language: LanguageCode }> {
  const picked = new Set<string>();
  if (Array.isArray(offeredRaw)) {
    for (const value of offeredRaw) {
      if (typeof value === "string" && LANGUAGE_SET.has(value)) picked.add(value);
    }
  }
  picked.add("en");
  const offered = LANGUAGES.map((l) => l.code).filter((code) => picked.has(code));
  const nonEnglish = offered.filter((code) => code !== "en");
  let primary: LanguageCode = "en";
  if (nonEnglish.length > 0) {
    primary = typeof primaryRaw === "string" && (nonEnglish as string[]).includes(primaryRaw)
      ? (primaryRaw as LanguageCode)
      : nonEnglish[0];
  }
  return { ok: true, value: { offered_languages: offered, primary_language: primary } };
}

function str(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

/** Full validation of the business editor form. Admin-only fields are read only for admins. */
export function parseBusinessFormData(formData: FormData, options: { admin: boolean }): Result<BusinessFormPayload> {
  const addressRaw = str(formData, "address").trim();
  if (addressRaw.length > 300) return { ok: false, message: "Keep the address to 300 characters or fewer." };
  const notesRaw = str(formData, "notes").trim();
  if (notesRaw.length > 2000) return { ok: false, message: "Keep the notes to 2,000 characters or fewer." };

  const languages = parseLanguages(formData.getAll("offered_languages"), str(formData, "primary_language"));
  if (!languages.ok) return languages;

  const hours = parseHoursField(str(formData, "hours"));
  if (!hours.ok) return hours;

  const faqs = parseFaqsField(str(formData, "faqs"));
  if (!faqs.ok) return faqs;

  const items = parseCatalogField(str(formData, "items"));
  if (!items.ok) return items;

  const payload: BusinessFormPayload = {
    address: addressRaw || null,
    notes: notesRaw || null,
    offered_languages: languages.value.offered_languages,
    primary_language: languages.value.primary_language,
    hours: hours.value.hours,
    faqs: faqs.value,
    items: items.value,
  };

  if (options.admin) {
    const name = str(formData, "name").trim();
    if (!name || name.length > 120) return { ok: false, message: "Add a business name (120 characters or fewer)." };
    payload.name = name;

    const type = str(formData, "type");
    if (!TYPE_VALUES.has(type)) return { ok: false, message: "Choose a business type." };
    payload.type = type;

    const status = str(formData, "status");
    if (!(STATUSES as readonly string[]).includes(status)) return { ok: false, message: "Choose a status." };
    payload.status = status;

    const plan = str(formData, "plan");
    if (!(PLANS as readonly string[]).includes(plan)) return { ok: false, message: "Choose a plan." };
    payload.plan = plan;
  }

  return { ok: true, value: payload };
}
