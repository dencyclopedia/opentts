// Step 15: with ADS_ENABLED false (production) the build holds no ad code and no ad boxes beyond
// the reserved house panels (docs/ADS.md §4).
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { DIST, builtPages } from "../helpers/dist";

function files(dir: string, out: string[] = []): string[] {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) files(p, out);
    else if (/\.(js|html|css)$/.test(f)) out.push(p);
  }
  return out;
}

describe("ads are off in the production build", () => {
  it("contains no loader, no network hook and no ad targets", () => {
    for (const f of files(DIST)) {
      const text = readFileSync(f, "utf8");
      expect(text.includes("__adsFill"), f).toBe(false);
      expect(text.includes("data-ad-target"), f).toBe(false);
      expect(text.includes("adslot__ad"), f.endsWith(".css") ? "css" : f).toBe(
        f.endsWith(".css"),
      );
    }
  });
  it("renders no 'Advertisement' label and no anchor zone", () => {
    for (const p of builtPages()) {
      expect(p.html.includes("Advertisement"), p.path).toBe(false);
      expect(p.html.includes('data-zone="anchor"'), p.path).toBe(false);
      expect(p.html.includes('data-ads="on"'), p.path).toBe(false);
    }
  });
  it("has no ad network domains", () => {
    const bad =
      /(googlesyndication|doubleclick\.net|adsbygoogle|ezoic|mediavine|raptive|adnxs)/i;
    for (const f of files(DIST))
      expect(bad.test(readFileSync(f, "utf8")), f).toBe(false);
  });
});
