import { describe, expect, it } from "bun:test";
import { addTokenFor } from "./adding";

describe("addTokenFor", () => {
  it("gives the same 32-byte token for the same key and another for another", async () => {
    const a = new Uint8Array(32).fill(1);
    const b = new Uint8Array(32).fill(2);
    const first = await addTokenFor(a);
    expect(first).toBe(await addTokenFor(a.buffer));
    expect(first).not.toBe(await addTokenFor(b));
    expect(first).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });

  it("does not hand back the key", async () => {
    const key = new Uint8Array(32).fill(9);
    expect(await addTokenFor(key)).not.toBe(Buffer.from(key).toString("base64url"));
  });
});
