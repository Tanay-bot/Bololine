import { describe, expect, it } from "vitest";
import { carrierGuides, dialDigits, fillNumber } from "@/lib/dashboard/forwarding";

const BOLO = "+12815550100";

describe("dialDigits and fillNumber", () => {
  it("turns a US E.164 number into 10 digits", () => {
    expect(dialDigits(BOLO)).toBe("2815550100");
    expect(dialDigits("2815550100")).toBe("2815550100");
    expect(dialDigits("+44 20 7946 0958")).not.toBe("");
  });

  it("fills {number10} and {number11}, with a placeholder when there is no number", () => {
    expect(fillNumber("**61*{number11}#", BOLO)).toBe("**61*12815550100#");
    expect(fillNumber("*71{number10}", BOLO)).toBe("*712815550100");
    expect(fillNumber("*71{number10}", null)).toBe("*71[BoloLine number]");
  });
});

describe("carrierGuides", () => {
  const guides = carrierGuides(BOLO);

  it("covers the four carrier groups with steps and a source link", () => {
    expect(guides.map((g) => g.id)).toEqual(["tmobile", "verizon", "att", "landline"]);
    for (const guide of guides) {
      expect(guide.steps.length).toBeGreaterThan(0);
      expect(guide.source.url).toMatch(/^https:\/\//);
    }
  });

  it("fills every code with the BoloLine number and leaves no template", () => {
    for (const guide of guides) {
      for (const code of guide.codes) {
        // The T-Mobile reset code (##004#) takes no number; every other code does.
        if (code.activate !== "##004#") expect(code.activate).toContain("2815550100");
        expect(code.activate).not.toMatch(/\{/);
        if (code.cancel) expect(code.cancel).not.toMatch(/\{/);
      }
    }
  });

  it("gives T-Mobile conditional forwarding codes and reset codes", () => {
    const tmo = guides.find((g) => g.id === "tmobile")!;
    const activates = tmo.codes.map((c) => c.activate);
    expect(activates).toContain("**61*12815550100#");
    expect(activates).toContain("**67*12815550100#");
    expect(activates).toContain("**61*12815550100**10#");
    expect(tmo.codes.map((c) => c.cancel)).toContain("##61#");
    expect(tmo.codes.map((c) => c.cancel)).toContain("##67#");
  });

  it("gives Verizon busy/no-answer forwarding and cancel", () => {
    const vzw = guides.find((g) => g.id === "verizon")!;
    expect(vzw.codes).toEqual([{ label: "Forward busy or unanswered calls", activate: "*712815550100", cancel: "*73" }]);
  });

  it("uses the BoloLine placeholder in guides when no number is assigned", () => {
    const empty = carrierGuides(null);
    const tmo = empty.find((g) => g.id === "tmobile")!;
    expect(tmo.codes[0].activate).toBe("**61*[BoloLine number]#");
  });
});
