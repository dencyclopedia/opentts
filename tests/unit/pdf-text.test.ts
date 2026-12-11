import { describe, expect, it } from "vitest";
import {
  buildLines,
  findFurniture,
  pageText,
  sections,
  type PdfItem,
} from "../../src/core/pdf-text";

const item = (str: string, x: number, y: number, h = 10): PdfItem => ({
  str,
  x,
  y,
  h,
});

describe("buildLines", () => {
  it("joins items on one baseline left to right and orders lines top to bottom", () => {
    const lines = buildLines([
      item("world", 60, 700),
      item("Hello", 10, 700),
      item("Second line", 10, 680),
    ]);
    expect(lines.map((l) => l.text)).toEqual(["Hello world", "Second line"]);
  });
  it("ignores empty items", () => {
    expect(
      buildLines([item(" ", 0, 10), item("a", 0, 20)]).map((l) => l.text),
    ).toEqual(["a"]);
  });
});

describe("headers, footers and page text", () => {
  const page = (n: number) =>
    buildLines([
      item("Annual Report 2025", 10, 780),
      item("Body text of page " + n + ".", 10, 700),
      item("More body text, line two.", 10, 688),
      item(String(n), 300, 20),
    ]);
  const pages = [1, 2, 3, 4].map(page);
  it("finds a repeated header and drops it with the page number", () => {
    const f = findFurniture(pages);
    expect(f.has("annual report #")).toBe(true);
    const t = pageText(pages[1]!, f, true);
    expect(t).not.toContain("Annual Report");
    expect(t).not.toMatch(/\b2$/);
    expect(t).toContain("Body text of page 2.");
  });
  it("keeps everything when skipping is off", () => {
    const t = pageText(pages[0]!, findFurniture(pages), false);
    expect(t).toContain("Annual Report 2025");
  });
  it("does not judge furniture with fewer than 3 pages", () => {
    expect(findFurniture(pages.slice(0, 2)).size).toBe(0);
  });
  it("starts a paragraph after a big gap and repairs hyphenation", () => {
    const lines = buildLines([
      item("This is exam-", 10, 700),
      item("ple text.", 10, 688),
      item("New paragraph.", 10, 640),
    ]);
    expect(pageText(lines, new Set(), false)).toBe(
      "This is example text.\n\nNew paragraph.",
    );
  });
});

describe("sections", () => {
  it("returns one section when the text fits", () => {
    expect(sections("Short text.", 100)).toEqual(["Short text."]);
  });
  it("cuts at sentence ends and loses no text", () => {
    const text = Array.from(
      { length: 30 },
      (_, i) => `Sentence number ${i}.`,
    ).join(" ");
    const parts = sections(text, 120);
    expect(parts.length).toBeGreaterThan(3);
    expect(parts.every((p) => p.length <= 120)).toBe(true);
    expect(parts.every((p) => p.endsWith("."))).toBe(true);
    expect(parts.join(" ")).toBe(text);
  });
  it("cuts a long unbroken string at the limit", () => {
    expect(sections("a".repeat(250), 100).map((p) => p.length)).toEqual([
      100, 100, 50,
    ]);
  });
});
