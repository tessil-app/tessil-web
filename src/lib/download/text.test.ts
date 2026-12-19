import { describe, expect, test } from "bun:test";
import { decodeText, parseTable } from "./text";

describe("decodeText", () => {
  test("utf-8, with or without a mark", () => {
    expect(decodeText(new TextEncoder().encode("één"))).toBe("één");
    expect(decodeText(new Uint8Array([0xef, 0xbb, 0xbf, 0x61]))).toBe("a");
  });
  test("older exports that are not utf-8", () => {
    expect(decodeText(new Uint8Array([0x65, 0xe9, 0x6e]))).toBe("eén");
  });
  test("utf-16 by its mark", () => {
    expect(decodeText(new Uint8Array([0xff, 0xfe, 0x61, 0x00]))).toBe("a");
  });
  test("a file that is not text", () => {
    expect(decodeText(new Uint8Array([0x50, 0x4b, 0x00, 0x03]))).toBeNull();
  });
});

describe("parseTable", () => {
  test("commas, quotes and line endings", () => {
    const t = parseTable('name,note\r\n"Smit, J.","said ""hi"""\nlast,\n');
    expect(t.rows).toEqual([
      ["name", "note"],
      ["Smit, J.", 'said "hi"'],
      ["last", ""],
    ]);
    expect(t.more).toBe(false);
  });
  test("semicolons and tabs are found by the first line", () => {
    expect(parseTable("a;b\n1,5;2").rows).toEqual([
      ["a", "b"],
      ["1,5", "2"],
    ]);
    expect(parseTable("a\tb\n1\t2").rows[1]).toEqual(["1", "2"]);
  });
  test("a line break inside quotes stays in its cell", () => {
    expect(parseTable('a,b\n"one\ntwo",3').rows[1]).toEqual(["one\ntwo", "3"]);
  });
  test("stops at the row limit and says so", () => {
    const t = parseTable("a\nb\nc\nd", 2);
    expect(t.rows).toEqual([["a"], ["b"]]);
    expect(t.more).toBe(true);
    expect(parseTable("a\nb\n", 2).more).toBe(false);
  });
  test("empty lines are skipped", () => {
    expect(parseTable("a\n\nb").rows).toEqual([["a"], ["b"]]);
  });
});
