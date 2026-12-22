import { describe, expect, it } from "bun:test";
import { sendLimits } from "./limits";
import { METERS } from "./plans";

describe("what one transfer may hold", () => {
  it("is what the pricing page says for each plan", () => {
    const rows = METERS[0]!.rows;
    const words = (bytes: number) => (bytes < 1024 ** 3 ? `${bytes / 1024 ** 2} MB` : `${bytes / 1024 ** 3} GB`);
    expect(words(sendLimits(null).transfer)).toBe(rows.none.value);
    expect(words(sendLimits("free").transfer)).toBe(rows.free.value);
    expect(words(sendLimits("pro").transfer)).toBe(rows.pro.value);
    expect(sendLimits("max")).toEqual(sendLimits("pro"));
  });
});
