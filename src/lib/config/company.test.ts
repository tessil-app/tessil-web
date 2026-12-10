import { describe, expect, it } from "bun:test";
import { COMPANY } from "./company";

// Deliberately red until the registration exists. Do not skip it.
describe("company details", () => {
  for (const [field, value] of Object.entries(COMPANY)) {
    it(`${field} is filled in`, () => {
      expect(value.trim()).not.toBe("");
    });
  }

  it("has a plausible KvK and VAT number", () => {
    expect(COMPANY.kvk).toMatch(/^\d{8}$/);
    expect(COMPANY.vat).toMatch(/^NL\d{9}B\d{2}$/);
  });
});
