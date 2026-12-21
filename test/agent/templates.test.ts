import { describe, expect, it } from "vitest";
import { BUSINESS_TEMPLATES, templateFor } from "../../src/lib/agent/templates";
import type { BusinessType } from "../../src/lib/agent/prompt";

describe("business type templates", () => {
  it("has a template for every business type", () => {
    const types: BusinessType[] = ["restaurant", "salon", "auto_shop", "tutoring", "other"];
    for (const type of types) {
      const template = BUSINESS_TEMPLATES[type];
      expect(template.type).toBe(type);
      expect(template.defaultFaqs.length).toBeGreaterThan(0);
      expect(template.catalogCategories.length).toBeGreaterThan(0);
      expect(template.defaultNotes.length).toBeGreaterThan(10);
      expect(template.greetingStyle.length).toBeGreaterThan(10);
      for (const faq of template.defaultFaqs) {
        expect(faq.q.length).toBeGreaterThan(0);
        expect(faq.a.length).toBeGreaterThan(0);
      }
    }
  });

  it("routes each type to the right server tool", () => {
    expect(BUSINESS_TEMPLATES.restaurant.tool).toBe("request_order");
    expect(BUSINESS_TEMPLATES.salon.tool).toBe("request_booking");
    expect(BUSINESS_TEMPLATES.auto_shop.tool).toBe("request_booking");
    expect(BUSINESS_TEMPLATES.tutoring.tool).toBe("request_booking");
    expect(BUSINESS_TEMPLATES.other.tool).toBe("take_message");
  });

  it("falls back to the other template for unknown values", () => {
    expect(templateFor("spaceship").type).toBe("other");
    expect(templateFor("salon").type).toBe("salon");
  });
});
