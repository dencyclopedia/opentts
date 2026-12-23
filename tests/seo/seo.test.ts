// Step 14 checks (docs/BUILD.md, docs/SEO.md §3-§10, §14). They read the built site.
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  builtPages,
  decode,
  distFile,
  hrefs,
  isNoindex,
  jsonLd,
  metaContent,
  titleOf,
  visibleText,
} from "../helpers/dist";

// Parsed JSON-LD is untyped on purpose; the assertions check the shape.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Rec = Record<string, any>;
const SITE = "https://opentts.app";
const pages = builtPages();
const indexable = pages.filter((p) => !isNoindex(p.html));
const sitemap = readFileSync(distFile("sitemap-0.xml"), "utf8");
const sitemapPaths = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) =>
  m[1]!.replace(SITE, ""),
);
const byPath = new Map(pages.map((p) => [p.path, p]));

describe("sitemap and robots", () => {
  it("lists exactly the indexable pages", () => {
    expect([...sitemapPaths].sort()).toEqual(
      indexable.map((p) => p.path).sort(),
    );
  });
  it("uses real dates, never in the future", () => {
    const dates = [...sitemap.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)].map(
      (m) => m[1]!,
    );
    expect(dates.length).toBe(sitemapPaths.length);
    for (const d of dates) {
      expect(d).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(new Date(d).getTime()).toBeLessThanOrEqual(Date.now());
    }
  });
  it("robots.txt blocks /api/ and /_dev/ and names the sitemap", () => {
    const r = readFileSync(distFile("robots.txt"), "utf8");
    expect(r).toContain("Disallow: /api/");
    expect(r).toContain("Disallow: /_dev/");
    expect(r).toContain(`Sitemap: ${SITE}/sitemap-index.xml`);
  });
  it("noindexes the dev pages and the 404 page", () => {
    for (const p of pages.filter(
      (x) => x.path.startsWith("/_dev/") || x.path === "/404.html",
    ))
      expect(isNoindex(p.html), p.path).toBe(true);
  });
});

describe("sponsor page", () => {
  it("is noindex, nofollow, out of the sitemap and linked in every footer", () => {
    const sponsor = byPath.get("/sponsor/")!;
    expect(metaContent(sponsor.html, "name", "robots")).toBe(
      "noindex, nofollow",
    );
    expect(sitemapPaths).not.toContain("/sponsor/");
    for (const p of indexable)
      expect(hrefs(p.html), p.path).toContain("/sponsor/");
  });
  it("is not blocked in robots.txt, so crawlers can read the noindex", () => {
    expect(readFileSync(distFile("robots.txt"), "utf8")).not.toContain(
      "/sponsor",
    );
  });
});

describe("per page head", () => {
  it("every indexable page has a unique title (<= 65 characters)", () => {
    const seen = new Map<string, string>();
    for (const p of indexable) {
      const t = titleOf(p.html);
      expect(t.length, `${p.path} title length`).toBeGreaterThan(8);
      expect(t.length, `${p.path} title "${t}"`).toBeLessThanOrEqual(65);
      expect(seen.get(t), `duplicate title ${t}`).toBeUndefined();
      seen.set(t, p.path);
    }
  });
  it("every indexable page has a unique description of sensible length", () => {
    const seen = new Map<string, string>();
    for (const p of indexable) {
      const d = decode(metaContent(p.html, "name", "description") ?? "");
      expect(d.length, `${p.path} description`).toBeGreaterThanOrEqual(70);
      expect(d.length, `${p.path} description`).toBeLessThanOrEqual(175);
      expect(seen.get(d), `duplicate description on ${p.path}`).toBeUndefined();
      seen.set(d, p.path);
    }
  });
  it("one H1, an absolute self canonical with a trailing slash", () => {
    for (const p of indexable) {
      expect(
        [...p.html.matchAll(/<h1[\s>]/g)].length,
        `${p.path} h1 count`,
      ).toBe(1);
      const c = /<link rel="canonical" href="([^"]+)"/.exec(p.html)?.[1];
      expect(c, `${p.path} canonical`).toBe(`${SITE}${p.path}`);
      expect(c!.endsWith("/")).toBe(true);
    }
  });
  it("<html lang> matches the locale of the page", () => {
    for (const p of indexable) {
      const lang = /<html lang="([^"]+)"/.exec(p.html)?.[1];
      const want = /^\/(de|es|pt|fr)\//.exec(p.path)?.[1] ?? "en";
      expect(lang, p.path).toBe(want);
    }
  });
  it("Open Graph and Twitter tags are complete and the image file exists", () => {
    for (const p of indexable) {
      for (const k of [
        "og:title",
        "og:description",
        "og:url",
        "og:image",
        "og:type",
      ])
        expect(
          metaContent(p.html, "property", k),
          `${p.path} ${k}`,
        ).toBeTruthy();
      expect(metaContent(p.html, "name", "twitter:card")).toBe(
        "summary_large_image",
      );
      const img = metaContent(p.html, "property", "og:image")!;
      expect(img.startsWith(`${SITE}/og/`)).toBe(true);
      expect(
        existsSync(distFile(img.replace(SITE, ""))),
        `${p.path} ${img}`,
      ).toBe(true);
    }
  });
  it("has favicons and a manifest", () => {
    for (const f of [
      "favicon.svg",
      "favicon-32.png",
      "apple-touch-icon.png",
      "site.webmanifest",
    ])
      expect(existsSync(distFile(f)), f).toBe(true);
  });
});

describe("hreflang", () => {
  // Two groups of equivalent pages: the home pages and the Read-PDF-aloud pages.
  const groups = [
    {
      name: "home",
      pages: [
        ["en", "/"],
        ["de", "/de/"],
        ["es", "/es/"],
        ["pt", "/pt/"],
        ["fr", "/fr/"],
      ],
    },
    {
      name: "read PDF aloud",
      pages: [
        ["en", "/read-pdf-aloud/"],
        ["de", "/de/pdf-vorlesen-lassen/"],
        ["es", "/es/leer-pdf-en-voz-alta/"],
        ["pt", "/pt/ler-pdf-em-voz-alta/"],
        ["fr", "/fr/pdf-en-audio/"],
      ],
    },
  ] as const;
  const grouped = groups.flatMap((g) => g.pages.map(([, p]) => p as string));
  it("each group lists every member, itself and x-default (the English page)", () => {
    for (const g of groups)
      for (const [self, path] of g.pages) {
        const html = byPath.get(path)!.html;
        const alt = new Map(
          [
            ...html.matchAll(
              /<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g,
            ),
          ].map((m) => [m[1]!, m[2]!]),
        );
        expect([...alt.keys()].sort(), path).toEqual([
          "de",
          "en",
          "es",
          "fr",
          "pt",
          "x-default",
        ]);
        expect(alt.get("x-default"), path).toBe(`${SITE}${g.pages[0][1]}`);
        for (const [lang, url] of alt) {
          if (lang === "x-default") continue;
          expect(url, `${g.name} ${path} ${lang}`).toBe(
            `${SITE}${g.pages.find(([l]) => l === lang)![1]}`,
          );
          const target = byPath.get(url.replace(SITE, ""))!;
          expect(target, url).toBeDefined();
          // Reciprocal: the target points back here.
          expect(target.html).toContain(
            `hreflang="${self}" href="${SITE}${path}"`,
          );
        }
        expect(html).toContain(`<html lang="${self}"`);
      }
  });
  it("no other page has hreflang", () => {
    for (const p of indexable.filter((x) => !grouped.includes(x.path)))
      expect(p.html.includes('<link rel="alternate" hreflang='), p.path).toBe(
        false,
      );
  });
});

describe("JSON-LD", () => {
  const types = (g: Record<string, unknown>) =>
    (g["@graph"] as Record<string, unknown>[]).map((n) => n["@type"]);
  it("parses on every indexable page with the types the page needs", () => {
    for (const p of indexable) {
      const blocks = jsonLd(p.html);
      expect(blocks.length, p.path).toBe(1);
      const t = types(blocks[0]!);
      expect(t, p.path).toContain("Organization");
      if (p.path === "/") expect(t).toContain("WebSite");
      else expect(t, p.path).toContain("BreadcrumbList");
      if (p.path.startsWith("/models/")) {
        expect(t).toContain("SoftwareApplication");
        expect(t).toContain("ItemList");
      }
      if (["/arena/", "/methodology/", "/licenses/"].includes(p.path))
        expect(t).toContain("Dataset");
      if (p.path === "/voices/") expect(t).toContain("ItemList");
    }
  });
  it("never claims ratings or reviews", () => {
    for (const p of indexable) {
      const s = JSON.stringify(jsonLd(p.html));
      expect(s.includes("aggregateRating"), p.path).toBe(false);
      expect(s.includes('"Review"'), p.path).toBe(false);
    }
  });
  it("WebApplication and Dataset carry their required fields", () => {
    for (const p of indexable) {
      for (const n of jsonLd(p.html)[0]!["@graph"] as Rec[]) {
        if (n["@type"] === "WebApplication") {
          expect(
            n.name && n.url && n.offers?.price === "0" && n.applicationCategory,
            p.path,
          ).toBeTruthy();
        }
        if (n["@type"] === "Dataset") {
          expect(n.license).toBe(
            "https://creativecommons.org/licenses/by/4.0/",
          );
          expect(n.dateModified).toMatch(/^\d{4}-\d{2}-\d{2}$/);
          expect(n.distribution.length).toBeGreaterThan(0);
          for (const d of n.distribution as Rec[])
            expect(
              existsSync(distFile(d.contentUrl.replace(SITE, ""))),
              d.contentUrl,
            ).toBe(true);
        }
        if (n["@type"] === "AudioObject")
          expect(
            n.contentUrl && n.transcript && n.duration,
            p.path,
          ).toBeTruthy();
      }
    }
  });
  it("FAQPage matches the visible questions and answers exactly", () => {
    for (const p of indexable) {
      const faq = (jsonLd(p.html)[0]!["@graph"] as Rec[]).find(
        (n) => n["@type"] === "FAQPage",
      );
      const visible = [
        ...p.html.matchAll(
          /<details[^>]*>\s*<summary[^>]*>([\s\S]*?)<\/summary>\s*<p[^>]*>([\s\S]*?)<\/p>/g,
        ),
      ].map((m) => [visibleText(m[1]!), visibleText(m[2]!)]);
      if (!faq) {
        expect(visible.length, `${p.path} shows a FAQ but has no FAQPage`).toBe(
          0,
        );
        continue;
      }
      const marked = faq.mainEntity.map((q: Rec) => [
        q.name,
        q.acceptedAnswer.text,
      ]);
      const norm = (rows: string[][]) =>
        rows.map((r) => r.map((c) => c.replace(/\s+/g, " ")));
      expect(norm(marked), p.path).toEqual(norm(visible));
    }
  });
});

describe("internal links and content", () => {
  const known = (href: string) => {
    const [pathPart] = href.split(/[?#]/);
    if (!pathPart) return true;
    return byPath.has(pathPart) || existsSync(distFile(pathPart));
  };
  it("no broken internal links, none to /api/", () => {
    for (const p of pages) {
      for (const h of hrefs(p.html)) {
        if (!h.startsWith("/") || h.startsWith("//")) continue;
        expect(h.startsWith("/api/"), `${p.path} links to ${h}`).toBe(false);
        // Hosted model files are served by the Worker, not built into dist.
        if (h.startsWith("/models/") && /\.[a-z0-9]+$/i.test(h)) continue;
        expect(known(h), `${p.path} -> ${h}`).toBe(true);
      }
    }
  });
  it("every indexable page is within two clicks of the home page", () => {
    const depth = new Map<string, number>([["/", 0]]);
    let frontier = ["/"];
    for (let d = 1; d <= 2; d++) {
      const next: string[] = [];
      for (const path of frontier)
        for (const h of hrefs(byPath.get(path)?.html ?? "")) {
          const target = h.split(/[?#]/)[0]!;
          if (
            !target.startsWith("/") ||
            depth.has(target) ||
            !byPath.has(target)
          )
            continue;
          depth.set(target, d);
          next.push(target);
        }
      frontier = next;
    }
    for (const p of indexable)
      expect(depth.has(p.path), `${p.path} is deeper than two clicks`).toBe(
        true,
      );
  });
  it("every indexable page has at least 150 words of server-rendered text", () => {
    const short: string[] = [];
    for (const p of indexable) {
      const words = visibleText(
        p.html.replace(/<(header|nav|footer)[\s\S]*?<\/\1>/g, " "),
      ).split(" ").length;
      if (words < 150) short.push(`${p.path} (${words})`);
    }
    expect(short).toEqual([]);
  });
});
