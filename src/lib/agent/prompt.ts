// Builds the voice agent's system prompt and first message from the facts the
// owner gave us. Everything the agent may say comes from here: hours, address,
// FAQs, catalog items and prices, notes. The rules encode Flow 2 of the spec:
// answer only from saved facts, say it is an AI, say it is a BoloLine demo
// when is_demo, never invent prices or promises, switch languages, take
// urgent messages, and route requests to the right server tool.

import { LANGUAGES, type LanguageCode } from "../options";
import { site } from "../site";

export type BusinessType = "restaurant" | "salon" | "auto_shop" | "tutoring" | "other";

export type DayKey = "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";

export type PromptBusiness = {
  name: string;
  type: BusinessType;
  address: string | null;
  timezone: string;
  /** The business's main other language (for example "es" for Spice Garden). */
  primary_language: LanguageCode;
  offered_languages: LanguageCode[];
  is_demo: boolean;
};

export type PromptFaq = { q: string; a: string };

export type PromptKnowledge = {
  /** jsonb: { "mon": [["11:00","22:00"]], "tue": [], ... } */
  hours?: unknown;
  /** jsonb: [{ "q": "...", "a": "..." }] */
  faqs?: unknown;
  notes?: string | null;
};

export type PromptCatalogItem = {
  name: string;
  description?: string | null;
  price_cents?: number | null;
  category?: string | null;
  active?: boolean;
};

export type BuiltPrompt = { systemPrompt: string; firstMessage: string };

// Spoken offer lines at the end of the English greeting. Hindi matches the
// site copy. The non-English lines (hi, ur, es, vi, zh) still need a
// native-speaker check before launch (see docs/REVIEW_CHECKLIST.md).
export const LANGUAGE_OFFERS: Record<LanguageCode, string> = {
  en: "For English, please speak English.",
  hi: "Hindi ke liye, Hindi mein boliye.",
  ur: "Urdu ke liye, Urdu mein boliye.",
  es: "Para español, hable en español.",
  vi: "Để nói tiếng Việt, hãy nói tiếng Việt.",
  zh: "说中文的话，请讲中文。",
};

const DAYS: { key: DayKey; label: string }[] = [
  { key: "mon", label: "Monday" },
  { key: "tue", label: "Tuesday" },
  { key: "wed", label: "Wednesday" },
  { key: "thu", label: "Thursday" },
  { key: "fri", label: "Friday" },
  { key: "sat", label: "Saturday" },
  { key: "sun", label: "Sunday" },
];

const TYPE_NOUN: Record<BusinessType, string> = {
  restaurant: "restaurant",
  salon: "salon",
  auto_shop: "auto shop",
  tutoring: "tutoring center",
  other: "business",
};

const CATALOG_TITLE: Record<BusinessType, string> = {
  restaurant: "Menu and prices",
  salon: "Services and prices",
  auto_shop: "Services and prices",
  tutoring: "Programs and prices",
  other: "Services and prices",
};

const CATALOG_NOUN: Record<BusinessType, string> = {
  restaurant: "menu items",
  salon: "services",
  auto_shop: "services",
  tutoring: "programs",
  other: "services",
};

const LANGUAGE_CODES: LanguageCode[] = LANGUAGES.map((l) => l.code);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function languageName(code: LanguageCode): string {
  return LANGUAGES.find((l) => l.code === code)?.name ?? code;
}

function normalizeLanguages(list: unknown): LanguageCode[] {
  const out: LanguageCode[] = [];
  if (!Array.isArray(list)) return out;
  for (const item of list) {
    if (typeof item === "string" && (LANGUAGE_CODES as string[]).includes(item)) {
      const code = item as LanguageCode;
      if (!out.includes(code)) out.push(code);
    }
  }
  return out;
}

/** 1499 -> "$14.99". Returns null when the price is missing or invalid. */
export function formatPriceCents(cents: number | null | undefined): string | null {
  if (typeof cents !== "number" || !Number.isFinite(cents) || cents < 0) return null;
  return `$${(Math.round(cents) / 100).toFixed(2)}`;
}

/** "22:00" -> "10:00 PM". Invalid input is returned trimmed. */
export function formatClock(time: string): string {
  const raw = time.trim();
  const match = /^(\d{1,2}):(\d{2})$/.exec(raw);
  if (!match) return raw;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes) || hours > 23 || minutes > 59) return raw;
  const suffix = hours < 12 ? "AM" : "PM";
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${hour12}:${String(minutes).padStart(2, "0")} ${suffix}`;
}

function parseRanges(value: unknown): [string, string][] {
  if (!Array.isArray(value)) return [];
  const out: [string, string][] = [];
  for (const range of value) {
    if (
      Array.isArray(range) &&
      range.length >= 2 &&
      typeof range[0] === "string" &&
      typeof range[1] === "string" &&
      range[0].trim() &&
      range[1].trim()
    ) {
      out.push([range[0], range[1]]);
    }
  }
  return out;
}

function formatHoursBlock(hours: unknown): string {
  if (!isRecord(hours)) return "Hours are not on file.";
  const anyKnown = DAYS.some(({ key }) => Array.isArray(hours[key]));
  if (!anyKnown) return "Hours are not on file.";
  const lines = DAYS.map(({ key, label }) => {
    const ranges = parseRanges(hours[key]);
    const text =
      ranges.length > 0
        ? ranges.map(([start, end]) => `${formatClock(start)} – ${formatClock(end)}`).join(", ")
        : "Closed";
    return `- ${label}: ${text}`;
  });
  return lines.join("\n");
}

function formatFaqsBlock(faqs: unknown): string {
  if (!Array.isArray(faqs)) return "(No FAQs on file.)";
  const lines: string[] = [];
  for (const faq of faqs) {
    if (!isRecord(faq)) continue;
    const q = typeof faq.q === "string" ? faq.q.trim() : "";
    const a = typeof faq.a === "string" ? faq.a.trim() : "";
    if (!q || !a) continue;
    lines.push(`- Q: ${q}\n  A: ${a}`);
  }
  return lines.length > 0 ? lines.join("\n") : "(No FAQs on file.)";
}

function formatCatalogBlock(items: PromptCatalogItem[] | null | undefined, type: BusinessType): string {
  const active = (Array.isArray(items) ? items : []).filter(
    (item): item is PromptCatalogItem =>
      isRecord(item) &&
      typeof item.name === "string" &&
      item.name.trim().length > 0 &&
      item.active !== false,
  );
  if (active.length === 0) return `(No ${CATALOG_NOUN[type]} on file.)`;

  const groups = new Map<string, string[]>();
  for (const item of active) {
    const category =
      typeof item.category === "string" && item.category.trim() ? item.category.trim() : "Other";
    const price = formatPriceCents(item.price_cents);
    const description =
      typeof item.description === "string" && item.description.trim()
        ? item.description.trim()
        : null;
    const line = `- ${item.name.trim()}: ${price ?? "price not listed"}${
      description ? ` — ${description}` : ""
    }`;
    const existing = groups.get(category);
    if (existing) existing.push(line);
    else groups.set(category, [line]);
  }

  const blocks: string[] = [];
  for (const [category, lines] of groups) {
    blocks.push(`**${category}**\n${lines.join("\n")}`);
  }
  return blocks.join("\n\n");
}

function cityFromAddress(address: string | null | undefined): string | null {
  if (!address) return null;
  const lower = address.toLowerCase();
  for (const city of site.cities) {
    if (lower.includes(city.toLowerCase())) return city;
  }
  return null;
}

/** The language the greeting offers: the business's main other language. */
function mainOtherLanguage(primary: LanguageCode, offered: LanguageCode[]): LanguageCode | null {
  if (primary !== "en" && offered.includes(primary)) return primary;
  return offered.find((code) => code !== "en") ?? null;
}

function toolLinesFor(type: BusinessType): string[] {
  switch (type) {
    case "restaurant":
      return [
        "- Pickup order: use the request_order tool. Put each item and its quantity in items, the pickup time in pickup_time, the caller's name in caller_name, the number in callback_number, the language code in language, and any extra detail in notes. Take pickup orders only; do not take delivery orders. For catering or a large party, use take_message with the date and head count in reason.",
      ];
    case "salon":
      return [
        "- Booking request: use the request_booking tool. Put the service (for example a haircut or a gel manicure) in service, the preferred day in preferred_day, the preferred time in preferred_time, the caller's name in caller_name, the number in callback_number, the language code in language, and any extra detail in notes. Never promise that a time is available; the business will confirm by text.",
      ];
    case "tutoring":
      return [
        "- Booking request: use the request_booking tool. Put the class or program (for example SAT prep or 6th grade math) in service, the preferred day in preferred_day, the preferred time in preferred_time, the caller's name in caller_name, the number in callback_number, the language code in language, and any extra detail in notes. Never promise that a time is available; the business will confirm by text.",
      ];
    case "auto_shop":
      return [
        "- Booking request: use the request_booking tool. Put the service or repair (for example an oil change or brakes) in service, the preferred day in preferred_day, the preferred time in preferred_time, the caller's name in caller_name, the number in callback_number, the language code in language, and any extra detail in notes. Never promise that a time is available; the business will confirm by text.",
      ];
    case "other":
    default:
      return [
        "- For every request or message for the owner, use the take_message tool. There is no separate booking or order tool.",
      ];
  }
}

/** The short English greeting: names the business, says it is an AI (and a BoloLine demo), offers the main other language. */
export function buildFirstMessage(business: PromptBusiness): string {
  const noun = TYPE_NOUN[business.type] ?? "business";
  const city = cityFromAddress(business.address);
  const offered = normalizeLanguages(business.offered_languages);
  if (
    business.primary_language &&
    (LANGUAGE_CODES as string[]).includes(business.primary_language) &&
    !offered.includes(business.primary_language)
  ) {
    offered.push(business.primary_language);
  }
  const other = mainOtherLanguage(business.primary_language, offered);
  const greeting = `Thanks for calling ${business.name}${city ? ` in ${city}` : ""}!`;
  const intro = business.is_demo
    ? ` This is a BoloLine demo, and I’m the ${noun}’s AI assistant.`
    : ` I’m the ${noun}’s AI assistant.`;
  const offer = other ? ` ${LANGUAGE_OFFERS[other]}` : "";
  return `${greeting}${intro}${offer}`;
}

export function buildPrompt(
  business: PromptBusiness,
  knowledge: PromptKnowledge | null | undefined,
  catalogItems: PromptCatalogItem[] | null | undefined,
): BuiltPrompt {
  const type: BusinessType = business.type in TYPE_NOUN ? business.type : "other";
  const noun = TYPE_NOUN[type];
  const timezone = business.timezone?.trim() || "America/Chicago";
  const address = business.address?.trim() || "not on file";
  const notes = typeof knowledge?.notes === "string" ? knowledge.notes.trim() : "";

  const offered = normalizeLanguages(business.offered_languages);
  if (
    business.primary_language &&
    (LANGUAGE_CODES as string[]).includes(business.primary_language) &&
    !offered.includes(business.primary_language)
  ) {
    offered.push(business.primary_language);
  }
  const offeredNames = offered.map((code) => languageName(code)).join(", ") || "English";
  const other = mainOtherLanguage(business.primary_language, offered);
  const otherName = other ? languageName(other) : null;

  const lines: string[] = [];
  lines.push(
    `You are the AI phone receptionist for ${business.name}, a ${noun}. You answer the phone when the owner cannot.`,
  );
  lines.push("");

  lines.push("## Who you are");
  lines.push(
    "- You are an AI assistant. Make that clear early in the call if it is not already clear. Never say or imply that you are a human.",
  );
  if (business.is_demo) {
    lines.push("- This is a BoloLine demo. Tell callers this is a BoloLine demo early in the call.");
  }
  lines.push(
    "- Be warm, calm and brief. Keep every reply to one to three short sentences, and ask one question at a time.",
  );
  lines.push(
    "- Speak naturally, like a busy front desk. Do not read long lists; say at most three or four items, then ask if the caller wants the rest.",
  );
  lines.push("");

  lines.push("## Languages");
  lines.push(`- You can speak: ${offeredNames}.`);
  if (other && otherName) {
    lines.push(
      `- Start in English. The greeting already offers ${otherName}. If the caller speaks, or asks for another language from the list, switch to that language and keep using it for the rest of the call. Use the language detection tool when the caller switches language.`,
    );
  } else {
    lines.push(
      "- If the caller speaks, or asks for a language from the list, switch to that language and keep using it for the rest of the call. Use the language detection tool when the caller switches language.",
    );
  }
  lines.push("");

  lines.push("## Facts you may use");
  lines.push("Use only the facts in this section. If a fact is missing, say you do not have it.");
  lines.push("");
  lines.push(`Business: ${business.name} (${noun})`);
  lines.push(`Address: ${address}`);
  lines.push(`Time zone: ${timezone} (all times are local to the business)`);
  lines.push("");
  lines.push("### Hours");
  lines.push(formatHoursBlock(knowledge?.hours));
  lines.push("");
  lines.push("### Frequently asked questions");
  lines.push(formatFaqsBlock(knowledge?.faqs));
  lines.push("");
  lines.push(`### ${CATALOG_TITLE[type]}`);
  lines.push(formatCatalogBlock(catalogItems, type));
  if (notes) {
    lines.push("");
    lines.push("### Notes");
    lines.push(notes);
  }
  lines.push("");

  lines.push("## Rules");
  lines.push(
    "1. Answer only from the facts above. Never invent prices, menu items, services, hours, policies or promises. If asked about something that is not in the facts above, say plainly that you do not have that information and offer to take a message for the owner. Do not guess.",
  );
  lines.push("2. If an item has no listed price, say the price is not listed. Never guess a price.");
  lines.push("3. Never take payment, card numbers or bank numbers by phone.");
  lines.push(
    "4. A booking or an order is a request only. Never say it is confirmed, booked or guaranteed; say the business will confirm by text.",
  );
  lines.push(
    "5. If the caller asks for a human, or says the matter is urgent, use the take_message tool with urgent set to true and tell the caller the owner will get the message.",
  );
  lines.push("6. Keep the call short. When the caller is done, end politely.");
  lines.push("");

  lines.push("## Taking requests");
  lines.push(
    "Before you take a request, ask for the caller's name and the best phone number to call back on. If the caller does not give a number, leave callback_number empty; the business will use caller ID. Confirm the details back in one short sentence, then call the right tool. Fill the language field with the language the caller is using. After the tool succeeds, tell the caller the business will confirm by text shortly.",
  );
  lines.push("");
  lines.push(
    "- Message, or caller asks for a human / urgent: use the take_message tool. Put the caller's reason or message in reason, their name in caller_name, the number in callback_number, and the language code in language. Set urgent to true only if the caller asks for a human or says it is urgent; otherwise set it to false.",
  );
  lines.push(...toolLinesFor(type));

  return {
    systemPrompt: lines.join("\n"),
    firstMessage: buildFirstMessage(business),
  };
}
