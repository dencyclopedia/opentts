import { describe, expect, it } from "vitest";
import { toolUi } from "../../src/i18n/tool-ui";
import { TOOL_UI_EN } from "../../src/i18n/tool-ui.en";

const keys = (o: unknown, p = ""): string[] =>
  o && typeof o === "object"
    ? Object.entries(o).flatMap(([k, v]) => keys(v, `${p}${k}.`))
    : [p];
const vars = (s: string) =>
  [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe("tool interface text", () => {
  for (const l of ["de", "es", "pt", "fr"]) {
    it(`${l} has every English key except accent names, and the same {placeholders}`, () => {
      const t = toolUi(l);
      expect(t).not.toBe(TOOL_UI_EN);
      const en = keys(TOOL_UI_EN).filter(
        (k) => !k.startsWith("settings.") && !k.startsWith("picker.accents."),
      );
      const has = new Set(keys(t));
      expect(en.filter((k) => !has.has(k))).toEqual([]);
      const walk = (a: unknown, b: unknown, p: string) => {
        if (typeof a === "string" && typeof b === "string")
          expect(vars(b), p).toEqual(vars(a));
        else if (a && typeof a === "object" && b && typeof b === "object")
          for (const k of Object.keys(a as object))
            if (k in (b as object))
              walk(
                (a as Record<string, unknown>)[k],
                (b as Record<string, unknown>)[k],
                `${p}${k}.`,
              );
      };
      walk(TOOL_UI_EN, t, "");
    });
    it(`${l} translates every setting the registry has`, () => {
      for (const k of [
        "speed",
        "language",
        "steps",
        "temperature",
        "rate",
        "pitch",
      ])
        expect(toolUi(l).settings[k]?.label, k).toBeTruthy();
    });
  }
  it("falls back to English", () => {
    expect(toolUi(undefined)).toBe(TOOL_UI_EN);
    expect(toolUi("xx")).toBe(TOOL_UI_EN);
  });
});
