// Internal linking rules (docs/SEO.md §10), checked on the built site. Search volume decides how many
// links a page gets, the visitor's intent decides from where. The plan is src/content/link-plan.ts.
import { describe, expect, it } from "vitest";
import {
  HUBS,
  LINK_BUDGET,
  MAX_NEXT_STEPS,
  PLAN,
  tierOf,
  volumeOf,
} from "../../src/content/link-plan";
import { NEXT_STEPS, parts } from "../../src/content/next-steps";
import { builtPages, isNoindex } from "../helpers/dist";

const pages = builtPages();
const indexable = pages.filter((p) => !isNoindex(p.html));
const paths = new Set(pages.map((p) => p.path));

interface Link {
  href: string;
  text: string;
  /** A link to the same page in another language. */
  switch: boolean;
}
function linksIn(html: string): Link[] {
  const out: Link[] = [];
  for (const m of html.matchAll(
    /<a\s([^>]*)href="(\/[^"#?]*)[^"]*"([^>]*)>([\s\S]*?)<\/a>/g,
  )) {
    let href = m[2]!;
    if (!href.endsWith("/") && !/\.[a-z0-9]+$/i.test(href)) href += "/";
    out.push({
      href,
      switch: /hreflang=/.test(m[1]! + m[3]!),
      text: m[4]!
        .replace(/<[^>]+>/g, "")
        .replace(/\s+/g, " ")
        .trim(),
    });
  }
  return out;
}
const clean = (html: string) =>
  html
    .replace(/<script[\s\S]*?<\/script>/g, "")
    .replace(/<head>[\s\S]*?<\/head>/, "");
/** Links in the page content only: no header, footer, scripts or head. */
const contentLinks = (html: string) =>
  linksIn(clean(html).replace(/<(header|footer)[\s\S]*?<\/\1>/g, ""));
const graph = new Map(
  pages.map((p) => [
    p.path,
    contentLinks(p.html).filter((l) => paths.has(l.href) && l.href !== p.path),
  ]),
);
/** Indexable pages that recommend a page: not the hubs, which list everything, and not the
 * language switch. */
const recommendedBy = new Map(
  indexable.map((p) => [
    p.path,
    indexable
      .filter(
        (q) =>
          !HUBS.includes(q.path) &&
          graph.get(q.path)!.some((l) => l.href === p.path && !l.switch),
      )
      .map((q) => q.path),
  ]),
);

describe("link plan", () => {
  it("covers exactly the indexable pages", () => {
    expect(Object.keys(PLAN).sort()).toEqual(
      indexable.map((p) => p.path).sort(),
    );
  });

  it("every page with demand names its search", () => {
    for (const [path, p] of Object.entries(PLAN))
      if (p.intent !== "support") {
        expect(p.search, path).toBeTruthy();
        expect(p.volume, path).not.toBeUndefined();
      }
  });
});

describe("internal links", () => {
  it("every indexable page is within two clicks of home using content links only", () => {
    const depth = new Map<string, number>([["/", 0]]);
    let frontier = ["/"];
    for (let d = 1; d <= 2; d++) {
      const next: string[] = [];
      for (const path of frontier)
        for (const l of graph.get(path) ?? [])
          if (!depth.has(l.href)) {
            depth.set(l.href, d);
            next.push(l.href);
          }
      frontier = next;
    }
    // About, privacy and terms belong in the footer; every other page is found from the content.
    const deep = indexable
      .filter((p) => !depth.has(p.path) && tierOf(p.path) !== "support")
      .map((p) => p.path);
    expect(deep).toEqual([]);
  });

  it("pages are recommended as often as their search volume deserves", () => {
    const wrong: string[] = [];
    for (const [path, from] of recommendedBy) {
      const tier = tierOf(path);
      if (tier === "support" || HUBS.includes(path)) continue;
      // A localized tool is reached from its own language and the language switch.
      if (/^\/(de|es|pt|fr)\//.test(path)) continue;
      const { min, max } = LINK_BUDGET[tier];
      if (from.length < min || from.length > max)
        wrong.push(`${path} (${tier}): ${from.length} [${from.join(" ")}]`);
    }
    expect(wrong).toEqual([]);
  });

  it("pages outside the hubs give only a few links", () => {
    const many = indexable
      .filter((p) => !HUBS.includes(p.path))
      .map(
        (p) =>
          [
            p.path,
            new Set(
              graph
                .get(p.path)!
                .filter((l) => !l.switch && tierOf(l.href) !== "support")
                .map((l) => l.href),
            ).size,
          ] as const,
      )
      .filter(([, n]) => n > 10);
    expect(many).toEqual([]);
  });

  it("a language page does not send its visitor to another language", () => {
    for (const p of indexable.filter(
      (x) => PLAN[x.path]?.intent === "language",
    ))
      for (const l of graph.get(p.path)!)
        expect(PLAN[l.href]?.intent, `${p.path} -> ${l.href}`).not.toBe(
          "language",
        );
  });

  it("the menus hold only pages with demand; the footer lists no single tool, model or language", () => {
    for (const p of indexable) {
      const html = clean(p.html);
      const header = linksIn(/<header[\s\S]*?<\/header>/.exec(html)![0]);
      // On a localized page the menu shows that language's own tool, whatever its volume.
      const own = p.path.slice(0, 4);
      const low = header.filter(
        (l) => tierOf(l.href) === "low" && !l.switch && !l.href.startsWith(own),
      );
      expect(
        low.map((l) => l.href),
        p.path,
      ).toEqual([]);
      const footers = html.match(/<footer[\s\S]*?<\/footer>/g) ?? [];
      const leaves = linksIn(footers.at(-1)!).filter(
        (l) =>
          !HUBS.includes(l.href) &&
          !/^\/(de|es|pt|fr)\/$/.test(l.href) &&
          PLAN[l.href] &&
          PLAN[l.href]!.intent !== "support",
      );
      expect(
        leaves.map((l) => l.href),
        p.path,
      ).toEqual([]);
    }
  });

  it("no page has a link per voice", () => {
    for (const p of indexable)
      expect(p.html, p.path).not.toMatch(/href="\/\?voice=/);
  });

  it("anchors describe their target (no 'here', 'how', 'click')", () => {
    const vague = /^(here|how|use|click here|read more|more|link|this page)$/i;
    const found: string[] = [];
    for (const p of pages)
      for (const l of contentLinks(p.html))
        if (vague.test(l.text))
          found.push(`${p.path} -> ${l.href} "${l.text}"`);
    expect(found).toEqual([]);
  });

  it("equivalent pages in other languages link to each other", () => {
    const pairs: [string, string][] = [
      ["/read-pdf-aloud/", "/de/pdf-vorlesen-lassen/"],
      ["/read-pdf-aloud/", "/es/leer-pdf-en-voz-alta/"],
      ["/read-pdf-aloud/", "/fr/pdf-en-audio/"],
      ["/read-pdf-aloud/", "/pt/ler-pdf-em-voz-alta/"],
    ];
    for (const [a, b] of pairs) {
      const to = (x: string, y: string) =>
        (graph.get(x) ?? []).some((l) => l.href === y);
      expect(to(a, b), `${a} -> ${b}`).toBe(true);
      expect(to(b, a), `${b} -> ${a}`).toBe(true);
    }
  });

  it("each localized home links to its localized PDF page", () => {
    for (const [home, pdf] of [
      ["/de/", "/de/pdf-vorlesen-lassen/"],
      ["/es/", "/es/leer-pdf-en-voz-alta/"],
      ["/fr/", "/fr/pdf-en-audio/"],
      ["/pt/", "/pt/ler-pdf-em-voz-alta/"],
    ] as const)
      expect(
        (graph.get(home) ?? []).some((l) => l.href === pdf),
        home,
      ).toBe(true);
  });
});

describe('"Where next?" sentences', () => {
  const steps = Object.entries(NEXT_STEPS).flatMap(([from, sentences]) =>
    sentences.flatMap((s) =>
      parts(s).flatMap((p) =>
        typeof p === "string" ? [] : [{ from, ...p, sentence: s }],
      ),
    ),
  );

  it("point to pages that exist, once per page, never to themselves", () => {
    for (const s of steps) {
      expect(paths.has(s.href), `${s.from} -> ${s.href}`).toBe(true);
      expect(s.href, s.from).not.toBe(s.from);
    }
    const seen = steps.map((s) => `${s.from} ${s.href}`);
    expect(seen.length).toBe(new Set(seen).size);
  });

  it("stay short", () => {
    for (const from of Object.keys(NEXT_STEPS))
      expect(
        steps.filter((s) => s.from === from).length,
        from,
      ).toBeLessThanOrEqual(MAX_NEXT_STEPS);
  });

  it("use a different link text on every page, and never one text for two pages", () => {
    const target = new Map<string, string>();
    for (const s of steps) {
      const key = s.text.toLowerCase();
      expect(target.has(key), `"${s.text}" on ${s.from}`).toBe(false);
      target.set(key, s.href);
      expect(s.sentence.length, "a link sits in a sentence").toBeGreaterThan(
        s.text.length + 10,
      );
    }
  });

  it("pages with more demand get more of them than pages with little", () => {
    const n = (t: string) => {
      const ps = Object.keys(PLAN).filter(
        (p) =>
          tierOf(p) === t && !HUBS.includes(p) && !/^\/(de|es|pt|fr)\//.test(p),
      );
      return (
        ps.reduce((a, p) => a + recommendedBy.get(p)!.length, 0) / ps.length
      );
    };
    expect(n("high")).toBeGreaterThan(n("mid"));
    expect(n("mid")).toBeGreaterThan(n("low"));
    expect(volumeOf("/hindi-text-to-speech/")).toBeGreaterThan(
      volumeOf("/portuguese-text-to-speech/"),
    );
  });
});
