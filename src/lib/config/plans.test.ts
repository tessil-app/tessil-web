import { describe, expect, it } from "bun:test";
import { comparisonGroups, METERS, planOf, untranslated, valueNl } from "./plans";

describe("the plans", () => {
  it("puts both paid tiers in the Pro column", () => {
    expect(planOf("pro")).toBe("pro");
    expect(planOf("max")).toBe("pro");
    expect(planOf("free")).toBe("free");
    expect(planOf(null)).toBe("none");
  });

  it("draws every bar as a share of Pro", () => {
    for (const m of METERS) {
      expect(m.rows.pro.share).toBe(1);
      expect(m.rows.none.share).toBeLessThan(m.rows.free.share);
    }
  });
});

describe("the plan texts in Dutch", () => {
  it("covers the group behind a launch flag too", () => {
    const titles = comparisonGroups({ accessKeys: true }).map((g) => g.title);
    expect(titles).toContain("From a terminal or an AI assistant");
  });

  it("has Dutch for every name, feature, title, label and note", () => {
    expect(untranslated()).toEqual([]);
  });

  it("keeps the numbers and puts days in Dutch", () => {
    expect(valueNl("30 days")).toBe("30 dagen");
    expect(valueNl("1 day")).toBe("1 dag");
    expect(valueNl("10 GB")).toBe("10 GB");
    expect(valueNl(true)).toBe(true);
  });
});
