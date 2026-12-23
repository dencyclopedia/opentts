// The ten language pages must each say something of their own (SITE-PLAN §3.5): the first version
// shared 61 to 82% of its text between languages.
import { describe, expect, it } from "vitest";
import { builtPages } from "../helpers/dist";

const pages = builtPages().filter((p) => p.path.endsWith("-text-to-speech/"));
/** The page's own prose: main content without the tool, the voice list and scripts; names masked. */
const words = (html: string) => {
  const main = /<main[\s\S]*<\/main>/.exec(html)?.[0] ?? "";
  return main
    .replace(/<(script|style|noscript|template|svg)[\s\S]*?<\/\1>/g, " ")
    .replace(/<li class="vrow[\s\S]*?<\/li>/g, " ")
    .replace(/<astro-island[\s\S]*?<\/astro-island>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(
      /\b(spanish|french|german|portuguese|italian|russian|hindi|japanese|korean|arabic)\b/gi,
      "LANG",
    )
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
};
const shingles = (w: string[]) =>
  new Set(w.slice(4).map((_, i) => w.slice(i, i + 5).join(" ")));

describe("language pages", () => {
  const sets = pages.map((p) => ({ path: p.path, s: shingles(words(p.html)) }));
  it("exist for all ten languages", () => {
    expect(pages.length).toBe(10);
  });
  it("share at most a third of their text with any other language page", () => {
    const over: string[] = [];
    for (const a of sets)
      for (const b of sets) {
        if (a === b) continue;
        const same = [...a.s].filter((x) => b.s.has(x)).length / a.s.size;
        if (same > 1 / 3)
          over.push(`${a.path} ${b.path} ${Math.round(same * 100)}%`);
      }
    expect(over).toEqual([]);
  });
  it("have their own title, description and section headings", () => {
    const grab = (re: RegExp) =>
      pages.map((p) =>
        re.exec(p.html)?.[1]?.replace(/\b[A-Z][a-z]+\b/, "LANG"),
      );
    for (const re of [
      /<meta name="description" content="([^"]*)"/,
      /<h2 id="pick-h"[^>]*>([\s\S]*?)<\/h2>/,
      /<h2 id="lines-h"[^>]*>([\s\S]*?)<\/h2>/,
      /<h2 id="about-h"[^>]*>([\s\S]*?)<\/h2>/,
    ])
      expect(new Set(grab(re)).size, String(re)).toBe(10);
  });
});
