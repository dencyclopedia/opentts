// SITE-PLAN §6 quality gate (also BUILD step 23): every page is a tool or has measured data, shows
// licences where models or voices appear, keeps measured dates fresh, and owns a primary search.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { builtPages } from "../helpers/dist";
import { indexableRoutes } from "../../src/seo/routes";

const pages = builtPages();
const indexable = new Set(indexableRoutes().map((r) => r.path));
const today = new Date();
const ageDays = (iso: string) =>
  Math.floor(
    (today.getTime() - new Date(iso + "T00:00:00Z").getTime()) / 864e5,
  );
const text = (html: string) =>
  html
    .replace(/<script[\s\S]*?<\/script>/g, " ")
    .replace(/<style[\s\S]*?<\/style>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/g, " ")
    .replace(/\s+/g, " ")
    .toLowerCase();

describe("freshness (SITE-PLAN §1.8: re-run the labs at least every 3 months)", () => {
  const speed = JSON.parse(readFileSync("data/speed/results.json", "utf8"));
  const acc = JSON.parse(readFileSync("data/accuracy/results.json", "utf8"));
  const dates: Record<string, string> = {
    "speed lab": speed.environment.measured,
    "accuracy lab": acc.measured,
  };
  for (const [k, d] of Object.entries(dates))
    it(`${k} was measured on a real date, not in the future, within 92 days`, () => {
      expect(d).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(ageDays(d)).toBeGreaterThanOrEqual(0);
      expect(
        ageDays(d),
        `${k} is ${ageDays(d)} days old: re-run it (SITE-PLAN §1.8)`,
      ).toBeLessThanOrEqual(92);
    });

  it("every model page shows the date its numbers were measured", () => {
    for (const p of pages.filter((p) => /^\/models\/[^/]+\/$/.test(p.path)))
      expect(text(p.html), p.path).toMatch(
        /measured:? 20\d\d-\d\d-\d\d|20\d\d-\d\d-\d\d/,
      );
  });
});

describe("licence block wherever a model or voice appears", () => {
  const registry = JSON.parse(readFileSync("registry/models.json", "utf8"));
  const names: string[] = registry.models.map((m: { name: string }) =>
    m.name.toLowerCase(),
  );
  it("links to /licenses/ from every indexable page that names a model", () => {
    const missing = pages
      .filter((p) => indexable.has(p.path) && p.path !== "/licenses/")
      .filter((p) => names.some((n) => text(p.html).includes(n)))
      .filter((p) => !p.html.includes('href="/licenses/'))
      .map((p) => p.path);
    expect(missing).toEqual([]);
  });
});

describe("every page has a job", () => {
  const tools = new Set([
    "/",
    "/de/",
    "/es/",
    "/pt/",
    "/fr/",
    "/robot-voice-generator/",
    "/pronunciation/",
    "/read-pdf-aloud/",
    "/audiobook-maker/",
    "/voice-over-generator/",
    "/arena/",
  ]);
  it("a page is a working tool, or shows measured data (a table or chart)", () => {
    const empty = pages
      .filter((p) => indexable.has(p.path) && !tools.has(p.path))
      .filter(
        (p) =>
          !/<table|data-chart|<figure|class="datatable|measured/i.test(
            p.html,
          ) && !/<astro-island/.test(p.html),
      )
      .map((p) => p.path);
    // Pure text pages (about, privacy, terms, methodology protocols) are documents, not content pages.
    const documents = ["/about/", "/privacy/", "/terms/", "/methodology/"];
    expect(empty.filter((p) => !documents.includes(p))).toEqual([]);
  });
});

describe("keyword map (SITE-PLAN §2.2): one owner page per search", () => {
  const plan = readFileSync("SITE-PLAN.md", "utf8");
  const rows = [...plan.matchAll(/^\| `(\/[^`]*)` \| ([^|]*)\|/gm)].map(
    (m) => ({
      path: m[1]!,
      primary: m[2]!
        .split("·")
        .map((s) =>
          s
            .replace(/\([^)]*\)/g, "")
            .replace(/[0-9,.+%]+/g, "")
            .replace(/\s+/g, " ")
            .trim()
            .toLowerCase(),
        )
        .flatMap((s) => s.split("/").map((x) => x.trim()))
        .filter((s) => s.length > 3),
    }),
  );
  it("every indexable page has a row in the map", () => {
    const mapped = new Set(rows.map((r) => r.path));
    // Trust pages (methodology, about, privacy, terms) are not search targets.
    const trust = ["/methodology/", "/about/", "/privacy/", "/terms/"];
    expect(
      [...indexable].filter((p) => !mapped.has(p) && !trust.includes(p)),
    ).toEqual([]);
  });
  it("no two pages claim the same primary search", () => {
    const seen = new Map<string, string>();
    const dup: string[] = [];
    for (const r of rows)
      for (const s of r.primary) {
        if (seen.has(s) && seen.get(s) !== r.path)
          dup.push(`${s}: ${seen.get(s)} and ${r.path}`);
        seen.set(s, r.path);
      }
    expect(dup).toEqual([]);
  });
});
