// The language pages say in words what the tests showed. These are the claims in
// src/content/language-notes.ts that name a line or a voice, checked against data/language-tests, so a
// new measurement cannot leave an old sentence behind.
import { describe, expect, it } from "vitest";
import {
  languageTests,
  testedLanguages,
} from "../../src/content/language-tests";
import { languageNotes } from "../../src/content/language-notes";

const SHORT: Record<string, string> = {
  sup: "supertonic-3",
  kok: "kokoro-82m",
  nano: "kitten-tts-2-nano",
  mini: "kitten-tts-2-mini",
  pip: "piper",
  poc: "pocket-tts",
  esp: "espeak-ng",
};
const cell = (lang: string, line: string, m: string) =>
  languageTests(lang).lines.find((l) => l.id === line)!.cells[SHORT[m]!]!;
const tested = (lang: string) =>
  Object.keys(SHORT).filter((m) =>
    languageTests(lang).models.some((x) => x.model === SHORT[m]),
  );
const neural = (lang: string) => tested(lang).filter((m) => m !== "esp");
type Who = "all" | "neural" | string[];
const who = (lang: string, w: Who) =>
  w === "all" ? tested(lang) : w === "neural" ? neural(lang) : w;

/** language, line, who read it right as typed, who read it wrong, who reads the rewrite right */
const CLAIMS: [string, string, { right?: Who; wrong?: Who; fixed?: Who }][] = [
  ["es", "accents", { right: "neural" }],
  ["es", "rr", { right: "all" }],
  ["es", "dieresis", { right: "neural" }],
  ["es", "roman", { wrong: "all", fixed: "all" }],
  ["es", "money", { wrong: "all", fixed: ["sup", "kok", "nano", "mini"] }],
  ["es", "money-es", { wrong: "neural", fixed: ["sup", "kok", "mini"] }],
  ["es", "time", { right: "all" }],
  ["es", "x", { right: ["sup", "mini", "pip", "esp"], wrong: ["kok", "nano"] }],
  ["ja", "kanji", { right: "all" }],
  ["ja", "counter", { right: "all" }],
  ["ja", "time", { right: "all" }],
  ["ja", "date", { wrong: "all", fixed: "all" }],
  ["ja", "yen", { wrong: "all", fixed: "all" }],
  ["ja", "hitoke", { wrong: "all", fixed: "all" }],
  ["ja", "romaji", { right: "all" }],
  ["ko", "linking", { right: "all" }],
  ["ko", "assimilation", { right: "all" }],
  ["ko", "palatal", { right: "all" }],
  ["ko", "time", { right: ["sup"], wrong: ["mini"], fixed: ["mini"] }],
  ["ko", "count", { wrong: "all", fixed: "all" }],
  ["ko", "age", { wrong: "all", fixed: "all" }],
  ["ko", "phone", { wrong: "all" }],
  ["ar", "sun", { right: "all" }],
  ["ar", "emphatic", { right: "all" }],
  ["ar", "throat", { right: "all" }],
  ["ar", "digits", { wrong: "all", fixed: "all" }],
  ["ar", "indic", { wrong: "all", fixed: "all" }],
  ["ar", "time", { wrong: "all", fixed: "all" }],
  ["ar", "abbr", { wrong: "all", fixed: "all" }],
  ["ar", "egyptian", { wrong: "all" }],
  ["hi", "schwa", { right: ["sup", "nano"] }],
  ["hi", "aspirated", { right: ["kok", "nano"] }],
  ["hi", "conjunct", { right: ["sup", "kok", "nano"] }],
  ["hi", "devdigits", { right: ["kok", "nano"] }],
  ["hi", "lakh", { wrong: "all", fixed: ["kok", "nano"] }],
  [
    "hi",
    "mixed",
    { right: ["sup"], wrong: ["kok", "nano", "mini", "esp"], fixed: ["nano"] },
  ],
  ["hi", "roman", { wrong: "all", fixed: "neural" }],
  ["ru", "reduction", { right: ["sup", "nano", "mini"] }],
  ["ru", "soft", { right: ["sup", "nano", "mini"] }],
  ["ru", "yery", { right: ["sup", "nano", "mini"] }],
  ["ru", "count", { wrong: "all", fixed: "all" }],
  ["ru", "abbr", { wrong: "all", fixed: "neural" }],
  ["fr", "liaison", { right: "neural" }],
  ["fr", "h", { right: ["sup", "nano", "mini", "pip"] }],
  ["fr", "roman", { wrong: "all", fixed: "neural" }],
  ["fr", "time", { wrong: "all" }],
  ["fr", "first", { wrong: "all", fixed: "all" }],
  ["fr", "phone", { right: ["kok", "nano", "mini", "pip"], wrong: ["sup"] }],
  ["fr", "english", { right: ["sup"], wrong: ["kok", "nano", "mini", "pip"] }],
  ["de", "umlaut", { right: ["sup", "nano", "mini"] }],
  ["de", "compound", { right: ["sup", "nano", "mini"], wrong: ["pip"] }],
  ["de", "date", { wrong: "all" }],
  ["de", "abbr", { wrong: "all" }],
  [
    "de",
    "money",
    {
      right: ["pip", "esp"],
      wrong: ["sup", "nano", "mini", "poc"],
      fixed: ["sup", "nano", "mini"],
    },
  ],
  ["de", "english", { right: ["sup"] }],
  ["pt", "x", { right: ["kok", "nano", "mini"] }],
  ["pt", "ordinal", { right: ["kok", "nano", "mini", "pip"] }],
  ["pt", "money", { wrong: "all" }],
  ["pt", "time", { wrong: "all" }],
  ["pt", "phone", { wrong: "all" }],
  ["pt", "roman", { right: ["nano", "mini"] }],
  ["it", "roman", { right: ["kok", "nano", "mini", "pip"] }],
  ["it", "ordinal", { right: ["kok", "nano", "mini", "pip"] }],
  ["it", "time", { right: ["kok", "nano", "mini", "pip"] }],
  ["it", "money", { wrong: "all" }],
  ["it", "phone", { wrong: "all" }],
  ["it", "units", { wrong: "all" }],
  ["it", "english", { wrong: ["nano", "mini", "pip", "esp"] }],
];

/** "All of our lines after the rewrite": as typed plus fixed must cover every judged line. */
const ALL_IN_THE_END: [string, string][] = [
  ["es", "sup"],
  ["es", "mini"],
  ["ja", "sup"],
  ["de", "sup"],
  ["de", "nano"],
  ["it", "kok"],
  ["hi", "nano"],
];

describe("language notes", () => {
  it("exist for every tested language, in the lengths search results show", () => {
    expect(testedLanguages.length).toBe(10);
    for (const code of testedLanguages) {
      const n = languageNotes(code);
      expect(n.title.length, n.title).toBeLessThanOrEqual(65);
      expect(n.description.length, n.description).toBeLessThanOrEqual(175);
      expect(n.faq.length).toBeGreaterThanOrEqual(3);
      expect(JSON.stringify(n)).not.toMatch(/undefined|NaN|null/);
    }
  });
  it.each(ALL_IN_THE_END)("%s: %s gets every line in the end", (lang, m) => {
    const r = languageTests(lang).models.find((x) => x.model === SHORT[m])!;
    expect(r.right + r.fixed).toBe(r.judged);
  });
  it.each(CLAIMS)("%s: %s", (lang, line, c) => {
    for (const m of who(lang, c.right ?? []))
      expect(cell(lang, line, m).ok, `${m} right`).toBe(true);
    for (const m of who(lang, c.wrong ?? []))
      expect(cell(lang, line, m).ok, `${m} wrong`).toBe(false);
    for (const m of who(lang, c.fixed ?? []))
      expect(cell(lang, line, m).fixOk, `${m} rewritten`).toBe(true);
  });
});
