import { describe, expect, it } from "vitest";
import {
  DAY_KEYS,
  daysFromHours,
  parseBusinessFormData,
  parseCatalogField,
  parseFaqsField,
  parseHoursField,
  parseLanguages,
  parsePriceDollars,
} from "@/lib/dashboard/business-schema";

const closedDay = { closed: true, open: "09:00", close: "17:00" };
const openDay = { closed: false, open: "11:00", close: "22:00" };

function hoursJson(overrides: Partial<Record<(typeof DAY_KEYS)[number], { closed: boolean; open: string; close: string }>> = {}) {
  const days: Record<string, { closed: boolean; open: string; close: string }> = {};
  for (const key of DAY_KEYS) days[key] = overrides[key] ?? closedDay;
  return JSON.stringify(days);
}

function buildForm(overrides: Record<string, string | string[]> = {}): FormData {
  const fd = new FormData();
  const values: Record<string, string | string[]> = {
    address: " 1234 Main St, Sugar Land, TX ",
    notes: " Pickup only. ",
    offered_languages: ["en", "hi", "ur", "es"],
    primary_language: "ur",
    hours: hoursJson({ mon: openDay, tue: openDay }),
    faqs: JSON.stringify([{ q: " Parking? ", a: " Free lot. " }, { q: "", a: "" }]),
    items: JSON.stringify([
      { name: " Butter Chicken ", description: " Creamy ", price: "14.99", category: "Mains", active: true },
      { name: "Naan", description: "", price: "", category: "Breads", active: false },
    ]),
    ...overrides,
  };
  for (const [key, value] of Object.entries(values)) {
    if (Array.isArray(value)) for (const v of value) fd.append(key, v);
    else fd.set(key, value);
  }
  return fd;
}

describe("daysFromHours", () => {
  it("reads the first range for each day and marks missing or invalid days closed", () => {
    const days = daysFromHours({
      mon: [["11:00", "22:00"], ["18:00", "20:00"]],
      tue: [],
      wed: [["bad", "22:00"]],
      thu: [["09:30", "17:00"]],
    });
    expect(days.mon).toEqual({ closed: false, open: "11:00", close: "22:00" });
    expect(days.tue.closed).toBe(true);
    expect(days.wed.closed).toBe(true);
    expect(days.thu).toEqual({ closed: false, open: "09:30", close: "17:00" });
    expect(days.sun.closed).toBe(true);
  });

  it("handles non-object input", () => {
    const days = daysFromHours(null);
    for (const key of DAY_KEYS) expect(days[key].closed).toBe(true);
  });
});

describe("parseHoursField", () => {
  it("builds jsonb hours with closed days as empty arrays", () => {
    const result = parseHoursField(hoursJson({ mon: openDay }));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.hours).toEqual({ mon: [["11:00", "22:00"]], tue: [], wed: [], thu: [], fri: [], sat: [], sun: [] });
    expect(result.value.days.mon).toEqual(openDay);
  });

  it("rejects bad JSON, invalid times and a close time before the open time", () => {
    expect(parseHoursField("{").ok).toBe(false);
    expect(parseHoursField(hoursJson({ mon: { closed: false, open: "9:00", close: "17:00" } })).ok).toBe(false);
    const backwards = parseHoursField(hoursJson({ mon: { closed: false, open: "22:00", close: "11:00" } }));
    expect(backwards.ok).toBe(false);
    if (!backwards.ok) expect(backwards.message).toMatch(/Monday/);
  });

  it("requires every day of the week", () => {
    expect(parseHoursField(JSON.stringify({ mon: openDay })).ok).toBe(false);
  });
});

describe("parseFaqsField", () => {
  it("trims and drops empty rows", () => {
    const result = parseFaqsField(JSON.stringify([{ q: " Q ", a: " A " }, { q: "", a: "" }, { q: "  ", a: "  " }]));
    expect(result).toEqual({ ok: true, value: [{ q: "Q", a: "A" }] });
  });

  it("rejects a half-filled FAQ and wrong types", () => {
    expect(parseFaqsField(JSON.stringify([{ q: "Q", a: "" }])).ok).toBe(false);
    expect(parseFaqsField("{}").ok).toBe(false);
    expect(parseFaqsField("not json").ok).toBe(false);
  });
});

describe("parsePriceDollars", () => {
  it("reads dollars and cents", () => {
    expect(parsePriceDollars("14.99")).toBe(1499);
    expect(parsePriceDollars("$1,200.50")).toBe(120050);
    expect(parsePriceDollars("14")).toBe(1400);
    expect(parsePriceDollars("14.5")).toBe(1450);
    expect(parsePriceDollars("14.")).toBe(1400);
    expect(parsePriceDollars("")).toBeNull();
    expect(parsePriceDollars("  ")).toBeNull();
  });

  it("rejects things that are not a price", () => {
    expect(parsePriceDollars("abc")).toBe("invalid");
    expect(parsePriceDollars("14.999")).toBe("invalid");
    expect(parsePriceDollars("-5")).toBe("invalid");
    expect(parsePriceDollars("14.99.1")).toBe("invalid");
  });
});

describe("parseCatalogField", () => {
  it("maps rows to catalog items with cents and defaults", () => {
    const result = parseCatalogField(
      JSON.stringify([
        { name: " Naan ", description: " ", price: "3", category: " Breads " },
        { name: "Mango Lassi", price: "", active: false },
      ]),
    );
    expect(result).toEqual({
      ok: true,
      value: [
        { name: "Naan", description: null, price_cents: 300, category: "Breads", active: true },
        { name: "Mango Lassi", description: null, price_cents: null, category: null, active: false },
      ],
    });
  });

  it("rejects a blank name or a bad price", () => {
    expect(parseCatalogField(JSON.stringify([{ name: "", price: "3" }])).ok).toBe(false);
    const badPrice = parseCatalogField(JSON.stringify([{ name: "Chai", price: "three" }]));
    expect(badPrice.ok).toBe(false);
    if (!badPrice.ok) expect(badPrice.message).toMatch(/Chai/);
  });
});

describe("parseLanguages", () => {
  it("always includes English and keeps a valid primary language", () => {
    expect(parseLanguages(["es", "hi"], "hi")).toEqual({
      ok: true,
      value: { offered_languages: ["en", "hi", "es"], primary_language: "hi" },
    });
  });

  it("falls back to the first offered non-English language for primary", () => {
    expect(parseLanguages(["ur", "es"], "vi")).toEqual({
      ok: true,
      value: { offered_languages: ["en", "ur", "es"], primary_language: "ur" },
    });
  });

  it("uses English only when no other language is offered, ignoring unknown codes", () => {
    expect(parseLanguages(["xx", "en"], "es")).toEqual({
      ok: true,
      value: { offered_languages: ["en"], primary_language: "en" },
    });
    expect(parseLanguages(undefined, "es")).toEqual({
      ok: true,
      value: { offered_languages: ["en"], primary_language: "en" },
    });
  });
});

describe("parseBusinessFormData", () => {
  it("parses an owner form and ignores admin fields", () => {
    const result = parseBusinessFormData(buildForm({ name: "Hacked", type: "salon", status: "live", plan: "standard" }), {
      admin: false,
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value).toEqual({
      address: "1234 Main St, Sugar Land, TX",
      notes: "Pickup only.",
      offered_languages: ["en", "hi", "ur", "es"],
      primary_language: "ur",
      hours: { mon: [["11:00", "22:00"]], tue: [["11:00", "22:00"]], wed: [], thu: [], fri: [], sat: [], sun: [] },
      faqs: [{ q: "Parking?", a: "Free lot." }],
      items: [
        { name: "Butter Chicken", description: "Creamy", price_cents: 1499, category: "Mains", active: true },
        { name: "Naan", description: null, price_cents: null, category: "Breads", active: false },
      ],
    });
    expect("name" in result.value).toBe(false);
    expect("status" in result.value).toBe(false);
  });

  it("validates admin-only fields for admins", () => {
    const missingName = parseBusinessFormData(buildForm(), { admin: true });
    expect(missingName.ok).toBe(false);
    const badType = parseBusinessFormData(buildForm({ name: "Cafe", type: "spaceship", status: "live", plan: "standard" }), {
      admin: true,
    });
    expect(badType.ok).toBe(false);
    const badStatus = parseBusinessFormData(buildForm({ name: "Cafe", type: "salon", status: "on", plan: "standard" }), {
      admin: true,
    });
    expect(badStatus.ok).toBe(false);
    const ok = parseBusinessFormData(buildForm({ name: " Cafe ", type: "salon", status: "live", plan: "standard" }), {
      admin: true,
    });
    expect(ok.ok).toBe(true);
    if (ok.ok) {
      expect(ok.value.name).toBe("Cafe");
      expect(ok.value.type).toBe("salon");
      expect(ok.value.status).toBe("live");
      expect(ok.value.plan).toBe("standard");
    }
  });

  it("returns clear errors for over-long text", () => {
    expect(parseBusinessFormData(buildForm({ address: "x".repeat(301) }), { admin: false }).ok).toBe(false);
    expect(parseBusinessFormData(buildForm({ notes: "x".repeat(2001) }), { admin: false }).ok).toBe(false);
  });
});
