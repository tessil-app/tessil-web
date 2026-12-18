import { describe, expect, test } from "bun:test";
import { openThumb, sealThumb, THUMB_MAX_BYTES } from "./thumb";

const key = () => crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt", "decrypt"]);

describe("sealed previews", () => {
  test("open to the same bytes, as a JPEG", async () => {
    const k = await key();
    const picture = crypto.getRandomValues(new Uint8Array(5000));
    const opened = await openThumb(await sealThumb(picture, k), k);
    expect(opened.type).toBe("image/jpeg");
    expect(new Uint8Array(await opened.arrayBuffer())).toEqual(picture);
  });
  test("sizes come in steps and stay under the server's cap", async () => {
    const k = await key();
    const a = await sealThumb(new Uint8Array(100), k);
    const b = await sealThumb(new Uint8Array(3000), k);
    expect(a.length).toBe(b.length);
    const large = await sealThumb(new Uint8Array(61_000), k);
    expect(large.length).toBeLessThanOrEqual(THUMB_MAX_BYTES);
    expect(sealThumb(new Uint8Array(62_000), k)).rejects.toThrow();
  });
  test("another key does not open it", async () => {
    const sealed = await sealThumb(new Uint8Array(100), await key());
    expect(openThumb(sealed, await key())).rejects.toThrow();
  });
});
