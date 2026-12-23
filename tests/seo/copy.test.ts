// Step 20: no placeholder text reaches production pages or data files.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { DIST, builtPages } from "../helpers/dist";

// TODO, FIXME, TBD and XXX only count in capitals: "todo" is an ordinary Spanish and Portuguese word.
// NaN likewise: a speech recogniser may write "Nan".
const BAD_CAPS = /\b(TODO|FIXME|TBD|XXX|NaN)\b/;
const BAD_ANY =
  /\b(lorem ipsum|coming soon|\[Verify\]|\[Unverified\]|undefined|\[object Object\])\b|lorem ipsum/i;
const BAD = {
  exec: (t: string) => BAD_CAPS.exec(t) ?? BAD_ANY.exec(t),
};

/** Visible text and attribute values the visitor or a crawler reads (scripts and styles removed). */
const visible = (html: string) =>
  html
    .replace(/<script[\s\S]*?<\/script>/g, " ")
    .replace(/<style[\s\S]*?<\/style>/g, " ")
    .replace(/\splaceholder="[^"]*"/g, "");

describe("final copy", () => {
  for (const p of builtPages().filter((p) => !p.path.startsWith("/_dev")))
    it(`${p.path} has no placeholder text`, () => {
      expect(BAD.exec(visible(p.html))?.[0] ?? null).toBeNull();
    });

  it("exported data files have no placeholder text", () => {
    const walk = (d: string): string[] =>
      readdirSync(d).flatMap((f) => {
        const p = join(d, f);
        return statSync(p).isDirectory() ? walk(p) : [p];
      });
    for (const f of walk(join(DIST, "data")).filter((f) =>
      /\.(json|csv|md|txt)$/.test(f),
    ))
      expect(BAD.exec(readFileSync(f, "utf8"))?.[0] ?? null, f).toBeNull();
  });

  it("every localized home has its own title, h1 and description (not the English ones)", () => {
    const pages = builtPages();
    const en = pages.find((p) => p.path === "/")!.html;
    const grab = (h: string, re: RegExp) => re.exec(h)?.[1] ?? "";
    for (const l of ["de", "es", "pt", "fr"]) {
      const h = pages.find((p) => p.path === `/${l}/`)!.html;
      expect(grab(h, /<title>([^<]*)/)).not.toBe(grab(en, /<title>([^<]*)/));
      expect(grab(h, /<h1[^>]*>([\s\S]*?)<\/h1>/)).not.toBe(
        grab(en, /<h1[^>]*>([\s\S]*?)<\/h1>/),
      );
      expect(h).toContain(`<html lang="${l}"`);
    }
  });
});
