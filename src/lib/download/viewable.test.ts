import { describe, expect, test } from "bun:test";
import { FILM_LIMIT, PDF_LIMIT, PICTURE_LIMIT, TEXT_LIMIT, viewKind } from "./viewable";

describe("viewKind", () => {
  test("pictures and short films by their ending", () => {
    expect(viewKind("a.JPG", null, 10)).toEqual({ kind: "img", type: "image/jpeg" });
    expect(viewKind("clip.mp4", "video/mp4", 10)).toEqual({ kind: "vid", type: "video/mp4" });
    expect(viewKind("Signed.PDF", null, 10)).toEqual({ kind: "pdf", type: "application/pdf" });
    expect(viewKind("memo.m4a", null, 10)).toEqual({ kind: "snd", type: "audio/mp4" });
    expect(viewKind("export.csv", "text/html", 10)).toEqual({ kind: "txt", type: "text/plain" });
  });
  test("the sender's type is not trusted", () => {
    expect(viewKind("page.html", "image/png", 10)).toBeNull();
    expect(viewKind("a.svg", "text/html", 10)?.type).toBe("image/svg+xml");
  });
  test("large files are saved, not shown", () => {
    expect(viewKind("a.png", null, PICTURE_LIMIT + 1)).toBeNull();
    expect(viewKind("a.mp4", null, FILM_LIMIT)).toBeNull();
    expect(viewKind("a.pdf", null, PDF_LIMIT)).toBeNull();
    expect(viewKind("a.log", null, TEXT_LIMIT)).toBeNull();
  });
  test("everything else is not shown", () => {
    expect(viewKind("a.docx", "application/pdf", 10)).toBeNull();
    expect(viewKind("page.html", "text/plain", 10)).toBeNull();
    expect(viewKind("noending", null, 10)).toBeNull();
  });
});
