import { describe, expect, it } from "vitest";
import {
  buildFirstMessage,
  buildPrompt,
  formatClock,
  formatPriceCents,
  LANGUAGE_OFFERS,
  type BusinessType,
  type PromptBusiness,
  type PromptCatalogItem,
} from "../../src/lib/agent/prompt";
import {
  spiceGardenBusiness,
  spiceGardenCatalog,
  spiceGardenKnowledge,
} from "../fixtures/spice-garden";

const FAQS = spiceGardenKnowledge.faqs as { q: string; a: string }[];

function promptFor(
  business: PromptBusiness,
  catalog: PromptCatalogItem[] = spiceGardenCatalog,
  knowledge = spiceGardenKnowledge,
) {
  return buildPrompt(business, knowledge, catalog);
}

describe("formatting helpers", () => {
  it("formats prices in cents as dollars", () => {
    expect(formatPriceCents(1499)).toBe("$14.99");
    expect(formatPriceCents(0)).toBe("$0.00");
    expect(formatPriceCents(349)).toBe("$3.49");
    expect(formatPriceCents(null)).toBeNull();
    expect(formatPriceCents(undefined)).toBeNull();
    expect(formatPriceCents(-5)).toBeNull();
    expect(formatPriceCents(Number.NaN)).toBeNull();
  });

  it("formats 24-hour clock times as 12-hour times", () => {
    expect(formatClock("11:00")).toBe("11:00 AM");
    expect(formatClock("9:05")).toBe("9:05 AM");
    expect(formatClock("12:00")).toBe("12:00 PM");
    expect(formatClock("12:30")).toBe("12:30 PM");
    expect(formatClock("22:00")).toBe("10:00 PM");
    expect(formatClock("00:00")).toBe("12:00 AM");
    expect(formatClock("soon")).toBe("soon");
  });
});

describe("buildPrompt for Spice Garden", () => {
  it("matches the snapshot for the Spice Garden seed", () => {
    expect(promptFor(spiceGardenBusiness)).toMatchSnapshot();
  });

  it("includes the AI disclosure, the BoloLine demo line and the business facts", () => {
    const { systemPrompt } = promptFor(spiceGardenBusiness);
    expect(systemPrompt).toContain("You are an AI assistant.");
    expect(systemPrompt).toContain("This is a BoloLine demo.");
    expect(systemPrompt).toContain("1234 Demo Drive, Sugar Land, TX 77479");
    expect(systemPrompt).toContain("America/Chicago");
    for (let day = 0; day < 7; day++) {
      expect(systemPrompt).toContain("11:00 AM – 10:00 PM");
    }
    for (const faq of FAQS) {
      expect(systemPrompt).toContain(faq.q);
      expect(systemPrompt).toContain(faq.a);
    }
    expect(systemPrompt).toContain("Phone requests are for pickup only.");
    expect(systemPrompt).toContain("Vegetarian");
    expect(systemPrompt).toContain("Halal");
  });

  it("lists every active menu item with its price and never invents prices", () => {
    const { systemPrompt } = promptFor(spiceGardenBusiness);
    expect(spiceGardenCatalog.length).toBeGreaterThanOrEqual(15);
    for (const item of spiceGardenCatalog) {
      const price = formatPriceCents(item.price_cents);
      expect(price).not.toBeNull();
      expect(systemPrompt).toContain(`${item.name}: ${price}`);
    }
    // The items the site copy mentions.
    expect(systemPrompt).toContain("Butter Chicken: $14.99");
    expect(systemPrompt).toContain("Garlic Naan: $3.49");
    expect(systemPrompt).toContain("Chicken Biryani: $13.99");
    expect(systemPrompt).toContain("Never invent prices");
    expect(systemPrompt).toContain("say the price is not listed");
  });

  it("does not mention inactive catalog items", () => {
    const catalog: PromptCatalogItem[] = [
      ...spiceGardenCatalog,
      {
        name: "Ghost Pepper Special",
        description: "Off the menu.",
        price_cents: 9999,
        category: "Specials",
        active: false,
      },
    ];
    const { systemPrompt } = promptFor(spiceGardenBusiness, catalog);
    expect(systemPrompt).not.toContain("Ghost Pepper Special");
    expect(systemPrompt).not.toContain("$99.99");
    expect(systemPrompt).not.toContain("**Specials**");
  });

  it("writes an English greeting that names the business, says AI and demo, and offers Spanish", () => {
    const { firstMessage, systemPrompt } = promptFor(spiceGardenBusiness);
    expect(firstMessage).toBe(
      "Thanks for calling Spice Garden in Sugar Land! This is a BoloLine demo, and I’m the restaurant’s AI assistant. Para español, hable en español.",
    );
    expect(systemPrompt).toContain("The greeting already offers Spanish.");
    expect(systemPrompt).toContain("You can speak: English, Hindi, Urdu, Spanish, Vietnamese, Mandarin.");
  });

  it("omits the BoloLine demo wording for a real (non-demo) business", () => {
    const { systemPrompt, firstMessage } = promptFor({
      ...spiceGardenBusiness,
      is_demo: false,
    });
    expect(systemPrompt).not.toContain("BoloLine demo");
    expect(firstMessage).not.toContain("BoloLine demo");
    expect(firstMessage).toBe(
      "Thanks for calling Spice Garden in Sugar Land! I’m the restaurant’s AI assistant. Para español, hable en español.",
    );
  });

  it("explains the rules: unknown facts, no promises, AI disclosure, urgent messages, language switch", () => {
    const { systemPrompt } = promptFor(spiceGardenBusiness);
    expect(systemPrompt).toContain("Answer only from the facts above.");
    expect(systemPrompt).toContain("offer to take a message");
    expect(systemPrompt).toMatch(/Never take payment/);
    expect(systemPrompt).toMatch(/Never say it is confirmed, booked or guaranteed/);
    expect(systemPrompt).toContain("asks for a human");
    expect(systemPrompt).toContain("urgent set to true");
    expect(systemPrompt).toContain("Use the language detection tool");
    expect(systemPrompt).toContain("Keep every reply to one to three short sentences");
  });
});

describe("tool routing by business type", () => {
  const cases: Array<{
    type: BusinessType;
    present: string[];
    absent: string[];
  }> = [
    {
      type: "restaurant",
      present: ["use the request_order tool", "use the take_message tool"],
      absent: ["request_booking"],
    },
    {
      type: "salon",
      present: ["use the request_booking tool", "use the take_message tool"],
      absent: ["request_order"],
    },
    {
      type: "auto_shop",
      present: ["use the request_booking tool", "use the take_message tool"],
      absent: ["request_order"],
    },
    {
      type: "tutoring",
      present: ["use the request_booking tool", "use the take_message tool"],
      absent: ["request_order"],
    },
    {
      type: "other",
      present: ["use the take_message tool"],
      absent: ["request_order", "request_booking"],
    },
  ];

  for (const { type, present, absent } of cases) {
    it(`routes ${type} requests to the right tool`, () => {
      const { systemPrompt } = promptFor({ ...spiceGardenBusiness, type });
      for (const text of present) expect(systemPrompt).toContain(text);
      for (const text of absent) expect(systemPrompt).not.toContain(text);
    });
  }
});

describe("hours, catalog and language edge cases", () => {
  it("shows Closed for an empty day and says hours are not on file when absent", () => {
    const partial = promptFor(spiceGardenBusiness, spiceGardenCatalog, {
      ...spiceGardenKnowledge,
      hours: { mon: [["11:00", "22:00"]], tue: [] },
    });
    expect(partial.systemPrompt).toContain("- Monday: 11:00 AM – 10:00 PM");
    expect(partial.systemPrompt).toContain("- Tuesday: Closed");
    expect(partial.systemPrompt).toContain("- Wednesday: Closed");

    const missing = promptFor(spiceGardenBusiness, spiceGardenCatalog, {
      ...spiceGardenKnowledge,
      hours: {},
    });
    expect(missing.systemPrompt).toContain("Hours are not on file.");

    const nullHours = buildPrompt(spiceGardenBusiness, null, spiceGardenCatalog);
    expect(nullHours.systemPrompt).toContain("Hours are not on file.");
    expect(nullHours.systemPrompt).toContain("(No FAQs on file.)");
  });

  it("handles multiple ranges in one day and empty catalog", () => {
    const split = promptFor(spiceGardenBusiness, spiceGardenCatalog, {
      ...spiceGardenKnowledge,
      hours: { mon: [["11:00", "14:30"], ["17:00", "22:00"]] },
    });
    expect(split.systemPrompt).toContain("- Monday: 11:00 AM – 2:30 PM, 5:00 PM – 10:00 PM");

    const empty = promptFor(spiceGardenBusiness, []);
    expect(empty.systemPrompt).toContain("(No menu items on file.)");
  });

  it("shows items without a price as price not listed", () => {
    const { systemPrompt } = promptFor(spiceGardenBusiness, [
      {
        name: "Seasonal Thali",
        description: "Ask about today's special.",
        price_cents: null,
        category: "Specials",
        active: true,
      },
    ]);
    expect(systemPrompt).toContain("- Seasonal Thali: price not listed — Ask about today's special.");
    expect(systemPrompt).not.toContain("$0.00");
  });

  it("groups an item with no category under Other and formats unknown types as business", () => {
    const { systemPrompt } = promptFor(
      { ...spiceGardenBusiness, type: "other", address: null },
      [{ name: "Consultation", price_cents: 2500, active: true }],
    );
    expect(systemPrompt).toContain("**Other**");
    expect(systemPrompt).toContain("- Consultation: $25.00");
    expect(systemPrompt).toContain("Address: not on file");
    expect(systemPrompt).toContain("a business");
  });
});

describe("buildFirstMessage", () => {
  it("offers Hindi when Hindi is the main other language", () => {
    expect(
      buildFirstMessage({
        ...spiceGardenBusiness,
        is_demo: false,
        primary_language: "hi",
      }),
    ).toBe(
      "Thanks for calling Spice Garden in Sugar Land! I’m the restaurant’s AI assistant. Hindi ke liye, Hindi mein boliye.",
    );
  });

  it("offers the first non-English language when the main language is English", () => {
    expect(
      buildFirstMessage({
        ...spiceGardenBusiness,
        address: null,
        primary_language: "en",
        offered_languages: ["en", "vi"],
      }),
    ).toBe(
      "Thanks for calling Spice Garden! This is a BoloLine demo, and I’m the restaurant’s AI assistant. Để nói tiếng Việt, hãy nói tiếng Việt.",
    );
  });

  it("omits the offer when English is the only language, and omits the city when unknown", () => {
    expect(
      buildFirstMessage({
        ...spiceGardenBusiness,
        address: "Somewhere else",
        is_demo: false,
        primary_language: "en",
        offered_languages: ["en"],
      }),
    ).toBe("Thanks for calling Spice Garden! I’m the restaurant’s AI assistant.");
  });

  it("offers every configured language line once, with the Spanish line for Spice Garden", () => {
    expect(LANGUAGE_OFFERS.es).toBe("Para español, hable en español.");
    expect(LANGUAGE_OFFERS.hi).toBe("Hindi ke liye, Hindi mein boliye.");
    expect(LANGUAGE_OFFERS.ur).toBe("Urdu ke liye, Urdu mein boliye.");
    expect(LANGUAGE_OFFERS.vi).toBe("Để nói tiếng Việt, hãy nói tiếng Việt.");
    expect(LANGUAGE_OFFERS.zh).toBe("说中文的话，请讲中文。");
  });
});
