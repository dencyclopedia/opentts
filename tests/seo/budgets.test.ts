// Step 17: build-blocking size budgets (docs/SEO.md §7) that do not need a browser:
// JavaScript before interaction (static import graph of the page's scripts and islands), fonts, images.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { DIST, builtPages, distFile, isNoindex } from "../helpers/dist";

const gz = (file: string) => gzipSync(readFileSync(file)).length;
const KB = 1024;

/** Scripts a page runs before interaction: module scripts, island entries and what they import statically. */
function scriptsOf(html: string): Set<string> {
  const seen = new Set<string>();
  const queue = [
    ...[...html.matchAll(/<script[^>]*\ssrc="([^"]+\.js)"/g)].map((m) => m[1]!),
    ...[...html.matchAll(/(?:component-url|renderer-url)="([^"]+)"/g)].map(
      (m) => m[1]!,
    ),
    ...[...html.matchAll(/<link rel="modulepreload" href="([^"]+)"/g)].map(
      (m) => m[1]!,
    ),
  ];
  // Inline module scripts import hashed chunks too.
  for (const m of html.matchAll(/import\(?\s*["'](\/_astro\/[^"']+\.js)["']/g))
    queue.push(m[1]!);
  while (queue.length) {
    const url = queue.pop()!;
    if (seen.has(url) || !url.startsWith("/")) continue;
    const file = distFile(url);
    if (!existsSync(file)) continue;
    seen.add(url);
    const src = readFileSync(file, "utf8");
    // Static imports only: `import x from "./a.js"` and `import "./a.js"`; dynamic import() is lazy.
    for (const m of src.matchAll(
      /(?:^|[;}\s])(?:import|export)\s*(?:[^'"()]*?\sfrom\s*)?["'](\.\/[^"']+\.js)["']/g,
    ))
      queue.push(`/_astro/${m[1]!.slice(2)}`);
  }
  return seen;
}

describe("JavaScript before interaction", () => {
  it("stays under 120 KB gzipped on content pages and 200 KB on tool pages", () => {
    for (const p of builtPages().filter((x) => !isNoindex(x.html))) {
      const total = [...scriptsOf(p.html)].reduce(
        (n, u) => n + gz(distFile(u)),
        0,
      );
      const tool = p.html.includes('data-layout="tool"');
      expect(
        total,
        `${p.path} loads ${Math.round(total / KB)} KB of script`,
      ).toBeLessThanOrEqual((tool ? 200 : 120) * KB);
    }
  });
  it("keeps three.js out of the first load of every page except through lazy imports", () => {
    for (const p of builtPages()) {
      const names = [...scriptsOf(p.html)].join(" ");
      expect(
        /three\.module/.test(names),
        `${p.path} loads three.js up front`,
      ).toBe(false);
    }
  });
});

describe("fonts", () => {
  const fonts = readdirSync(join(DIST, "fonts")).filter((f) =>
    f.endsWith(".woff2"),
  );
  it("preloads at most the two critical files, within 90 KB together", () => {
    for (const p of builtPages()) {
      const pre = [
        ...p.html.matchAll(/<link rel="preload" href="(\/fonts\/[^"]+)"/g),
      ].map((m) => m[1]!);
      expect(pre.length, p.path).toBeLessThanOrEqual(2);
      expect(
        pre.reduce((n, u) => n + statSync(distFile(u)).size, 0),
        p.path,
      ).toBeLessThanOrEqual(90 * KB);
    }
  });
  it("uses font-display swap for every face", () => {
    const css = readdirSync(join(DIST, "_astro"))
      .filter((f) => f.endsWith(".css"))
      .map((f) => readFileSync(join(DIST, "_astro", f), "utf8"))
      .join("\n");
    // Metric-override fallbacks use local() fonts only: nothing to download, nothing to swap.
    const faces = (css.match(/@font-face\s*\{[^}]*\}/g) ?? []).filter((f) =>
      /url\(/.test(f),
    );
    expect(faces.length).toBeGreaterThan(0);
    for (const f of faces) expect(f).toMatch(/font-display:\s*swap/);
    expect(fonts.length).toBeGreaterThan(0);
  });
});

describe("images", () => {
  it("every <img> has alt, width and height and a modern format", () => {
    for (const p of builtPages()) {
      for (const m of p.html.matchAll(/<img\b[^>]*>/g)) {
        const tag = m[0];
        expect(/\salt=/.test(tag), `${p.path} ${tag.slice(0, 80)}`).toBe(true);
        expect(
          /\swidth="\d+"/.test(tag) && /\sheight="\d+"/.test(tag),
          `${p.path} ${tag.slice(0, 80)}`,
        ).toBe(true);
        const src = /\ssrc="([^"]+)"/.exec(tag)?.[1] ?? "";
        expect(/\.(webp|avif|svg)(\?|$)/.test(src), `${p.path} ${src}`).toBe(
          true,
        );
      }
    }
  });
  it("no built file is over 5 MB (host limit is 25 MiB)", () => {
    const big: string[] = [];
    const walk = (d: string) => {
      for (const f of readdirSync(d)) {
        const p = join(d, f);
        if (statSync(p).isDirectory()) walk(p);
        else if (statSync(p).size > 5 * 1024 * 1024) big.push(p);
      }
    };
    walk(DIST);
    expect(big).toEqual([]);
  });
});
