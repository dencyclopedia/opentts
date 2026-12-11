// Reads the built site (dist/) for the SEO and header tests.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

export const DIST = join(process.cwd(), "dist");

export interface Page {
  path: string;
  file: string;
  html: string;
}

function walk(dir: string, out: string[] = []): string[] {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

export function builtPages(): Page[] {
  if (!existsSync(DIST))
    throw new Error("dist/ is missing: run `pnpm build` first");
  return walk(DIST)
    .filter((f) => f.endsWith(".html"))
    .map((file) => {
      const rel = file.slice(DIST.length).replaceAll("\\", "/");
      const path =
        rel === "/index.html" ? "/" : rel.replace(/index\.html$/, "");
      return { path, file, html: readFileSync(file, "utf8") };
    });
}

export const distFile = (p: string) => join(DIST, p);

export const metaContent = (
  html: string,
  attr: string,
  name: string,
): string | undefined =>
  new RegExp(`<meta[^>]*${attr}="${name}"[^>]*content="([^"]*)"`, "i").exec(
    html,
  )?.[1] ??
  new RegExp(`<meta[^>]*content="([^"]*)"[^>]*${attr}="${name}"`, "i").exec(
    html,
  )?.[1];

export const decode = (s: string) =>
  s
    .replaceAll("&amp;", "&")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">");

export const titleOf = (html: string) =>
  decode(/<title>([^<]*)<\/title>/.exec(html)?.[1] ?? "");
export const isNoindex = (html: string) =>
  /<meta[^>]*name="robots"[^>]*noindex/i.test(html);

export const visibleText = (html: string): string =>
  decode(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
      .replace(/<[^>]+>/g, " "),
  )
    .replace(/\s+/g, " ")
    .trim();

export const jsonLd = (html: string): Record<string, unknown>[] =>
  [
    ...html.matchAll(
      /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g,
    ),
  ].map((m) => JSON.parse(m[1]!));

export const hrefs = (html: string): string[] =>
  [...html.matchAll(/<a\b[^>]*\shref="([^"]+)"/g)].map((m) => decode(m[1]!));
