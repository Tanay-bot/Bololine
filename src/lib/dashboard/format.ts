// Pure formatting helpers for the owner dashboard. No React, no Supabase, so
// they are easy to unit test and safe in client and server components.

import { formatUsPhone, type LanguageCode } from "../options";

export type OutcomeTone = "teal" | "amber" | "red" | "neutral";

const OUTCOME_LABELS: Record<string, string> = {
  answered: "Answered",
  message: "Message",
  booking: "Booking",
  order: "Order",
  hung_up: "Hung up",
  failed: "Failed",
};

export function outcomeLabel(outcome: string | null | undefined): string {
  if (!outcome) return "Unknown";
  return OUTCOME_LABELS[outcome] ?? outcome.replace(/_/g, " ");
}

/** Colour meaning follows the design system: teal = BoloLine/answered, amber = request, red = missed. */
export function outcomeTone(outcome: string | null | undefined): OutcomeTone {
  switch (outcome) {
    case "answered":
    case "booking":
    case "order":
      return "teal";
    case "message":
      return "amber";
    case "failed":
      return "red";
    default:
      return "neutral";
  }
}

/** 73 -> "1m 13s"; 42 -> "42s"; null -> "—". */
export function formatDuration(seconds: number | null | undefined): string {
  if (typeof seconds !== "number" || !Number.isFinite(seconds) || seconds < 0) return "—";
  const total = Math.round(seconds);
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  if (minutes === 0) return `${rest}s`;
  return `${minutes}m ${String(rest).padStart(2, "0")}s`;
}

/** +12815550100 -> "(281) 555-0100"; other numbers stay as stored; null -> "Unknown caller". */
export function formatCaller(number: string | null | undefined): string {
  const value = (number ?? "").trim();
  if (!value) return "Unknown caller";
  if (/^\+1\d{10}$/.test(value)) return formatUsPhone(value);
  return value;
}

/** A call time in the business's timezone, e.g. "Dec 20, 5:24 PM". */
export function formatCallTime(iso: string | null | undefined, timeZone = "America/Chicago"): string {
  if (!iso) return "Time not recorded";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Time not recorded";
  try {
    return new Intl.DateTimeFormat("en-US", {
      timeZone,
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(date);
  } catch {
    return new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Chicago",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(date);
  }
}

/** Long date for a call detail page, e.g. "Sunday, December 20, 2026 at 5:24 PM". */
export function formatCallDateLong(iso: string | null | undefined, timeZone = "America/Chicago"): string {
  if (!iso) return "Time not recorded";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Time not recorded";
  try {
    return new Intl.DateTimeFormat("en-US", {
      timeZone,
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(date);
  } catch {
    return formatCallTime(iso, "America/Chicago");
  }
}

export function asLanguage(value: unknown): LanguageCode | null {
  return value === "en" || value === "hi" || value === "ur" || value === "es" || value === "vi" || value === "zh"
    ? value
    : null;
}
