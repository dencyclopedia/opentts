// Internal linking rules (docs/SEO.md §10). They read the built site and check that the link graph
// does not depend on the header and footer: every indexable page is reachable in two clicks through
// links inside the page content, every page receives several contextual links, anchors describe
// their target, and equivalent pages in different languages link to each other.
import { describe, expect, it } from "vitest";
import { builtPages, isNoindex } from "../helpers/dist";

const pages = builtPages();
const indexable = pages.filter((p) => !isNoindex(p.html));
const paths = new Set(pages.map((p) => p.path));

/** Links in the page content only: no header, footer, scripts or head. */
function contentLinks(html: string): { href: string; text: string }[] {
  const body = html
    .replace(/<script[\s\S]*?<\/script>/g, "")
    .replace(/<head>[\s\S]*?<\/head>/, "")
    .replace(/<(header|footer)[\s\S]*?<\/\1>/g, "");
  const out: { href: string; text: string }[] = [];
  for (const m of body.matchAll(
    /<a\s[^>]*href="(\/[^"#?]*)[^"]*"[^>]*>([\s\S]*?)<\/a>/g,
  )) {
    let href = m[1]!;
    if (!href.endsWith("/") && !/\.[a-z0-9]+$/i.test(href)) href += "/";
    out.push({
      href,
      text: m[2]!
        .replace(/<[^>]+>/g, "")
        .replace(/\s+/g, " ")
        .trim(),
    });
  }
  return out;
}
const graph = new Map(
  pages.map((p) => [
    p.path,
    contentLinks(p.html).filter((l) => paths.has(l.href) && l.href !== p.path),
  ]),
);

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
    const deep = indexable.filter((p) => !depth.has(p.path)).map((p) => p.path);
    expect(deep).toEqual([]);
  });

  it("every indexable page gets at least three contextual links from other pages", () => {
    const inbound = new Map<string, Set<string>>();
    for (const [from, links] of graph)
      for (const l of links) {
        if (!inbound.has(l.href)) inbound.set(l.href, new Set());
        inbound.get(l.href)!.add(from);
      }
    const thin = indexable
      .map((p) => [p.path, inbound.get(p.path)?.size ?? 0] as const)
      .filter(([, n]) => n < 3);
    expect(thin).toEqual([]);
  });

  it("anchors describe their target (no 'here', 'how', 'click')", () => {
    const vague = /^(here|how|click here|read more|more|link|this page)$/i;
    const found: string[] = [];
    for (const p of pages)
      for (const l of contentLinks(p.html))
        if (vague.test(l.text))
          found.push(`${p.path} -> ${l.href} "${l.text}"`);
    expect(found).toEqual([]);
  });

  it("every page links onward to at least three pages in its content", () => {
    const few = indexable
      .map(
        (p) =>
          [
            p.path,
            new Set(graph.get(p.path)!.map((l) => l.href)).size,
          ] as const,
      )
      .filter(([, n]) => n < 3);
    // Legal pages are short on purpose; everything else must offer a way on.
    expect(few.filter(([path]) => !["/terms/"].includes(path))).toEqual([]);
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
