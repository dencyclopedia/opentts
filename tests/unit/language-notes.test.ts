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
  ["es", "roman", { right: "all" }],
  ["es", "ordinal", { right: "all" }],
  ["es", "money", { right: "all" }],
  ["es", "money-es", { right: "all" }],
  ["es", "x", { wrong: ["kok", "nano", "pip"], fixed: ["nano", "pip"] }],
  ["ja", "kanji", { right: "all" }],
  ["ja", "counter", { right: "all" }],
  ["ja", "time", { right: "all" }],
  ["ja", "date", { right: "all" }],
  ["ja", "yen", { right: "all" }],
  ["ja", "hitoke", { wrong: "all", fixed: "all" }],
  ["ja", "romaji", { right: "all" }],
  ["ko", "linking", { right: "all" }],
  ["ko", "assimilation", { right: "all" }],
  ["ko", "palatal", { right: "all" }],
  ["ko", "time", { right: "all" }],
  ["ko", "count", { right: "all" }],
  ["ko", "age", { right: "all" }],
  ["ko", "month", { wrong: ["mini"] }],
  ["ko", "units", { wrong: ["mini"] }],
  ["ko", "phone", { wrong: "all" }],
  ["ko", "english", { wrong: ["mini"], fixed: ["mini"] }],
  ["ar", "sun", { right: "all" }],
  ["ar", "emphatic", { right: "all" }],
  ["ar", "throat", { right: "all" }],
  ["ar", "digits", { right: "all" }],
  ["ar", "indic", { right: "all" }],
  ["ar", "date", { right: "all" }],
  ["ar", "time", { right: "all" }],
  ["ar", "abbr", { right: "all" }],
  ["ar", "egyptian", { wrong: "all" }],
  ["ar", "english", { wrong: "all" }],
  ["hi", "schwa", { right: ["sup", "nano"] }],
  ["hi", "aspirated", { right: ["kok", "nano"] }],
  ["hi", "conjunct", { right: ["sup", "kok", "nano"] }],
  ["hi", "devdigits", { right: "all" }],
  ["hi", "lakh", { right: "neural" }],
  [
    "hi",
    "mixed",
    { right: ["sup"], wrong: ["kok", "nano", "mini", "esp"], fixed: ["nano"] },
  ],
  ["hi", "roman", { wrong: "all", fixed: "neural" }],
  ["ru", "reduction", { right: ["sup", "nano", "mini"] }],
  ["ru", "soft", { right: ["sup", "nano", "mini"] }],
  ["ru", "yery", { right: ["sup", "nano", "mini"] }],
  ["ru", "ordinal", { right: "neural" }],
  ["ru", "count", { right: "neural" }],
  ["ru", "abbr", { right: "neural", wrong: ["esp"] }],
  ["fr", "liaison", { right: "neural" }],
  ["fr", "h", { right: ["sup", "nano", "mini", "pip"] }],
  ["fr", "roman", { right: "neural" }],
  [
    "fr",
    "time",
    { right: ["kok", "nano", "mini", "pip"], wrong: ["sup", "esp"] },
  ],
  ["fr", "first", { right: "neural" }],
  [
    "fr",
    "phone",
    { right: ["kok", "nano", "mini", "pip"], wrong: ["sup", "esp"] },
  ],
  ["fr", "english", { right: ["sup"], wrong: ["kok", "nano", "mini", "pip"] }],
  ["de", "umlaut", { right: ["sup", "nano", "mini"] }],
  ["de", "compound", { right: ["sup", "nano", "mini", "pip", "esp"] }],
  ["de", "date", { right: ["sup", "nano", "mini", "poc", "esp"] }],
  ["de", "time", { right: ["sup", "nano", "pip", "poc", "esp"] }],
  ["de", "money", { right: "all" }],
  ["de", "phone", { wrong: ["sup"] }],
  [
    "de",
    "english",
    {
      right: ["sup"],
      wrong: ["nano", "mini", "pip", "esp"],
      fixed: ["nano", "mini", "pip", "esp"],
    },
  ],
  ["pt", "x", { right: ["kok", "nano", "mini"] }],
  ["pt", "ordinal", { right: "neural" }],
  ["pt", "money", { right: ["sup", "kok", "nano", "mini", "poc", "esp"] }],
  ["pt", "time", { right: ["sup", "kok", "nano", "mini", "poc"] }],
  [
    "pt",
    "phone",
    { right: ["sup", "nano"], wrong: ["kok", "mini", "pip", "poc", "esp"] },
  ],
  ["pt", "european", { right: ["sup", "nano", "mini", "pip"] }],
  ["it", "roman", { right: "neural" }],
  ["it", "ordinal", { right: "all" }],
  ["it", "time", { right: "all" }],
  ["it", "money", { right: ["sup", "kok", "nano", "mini", "pip"] }],
  ["it", "english", { wrong: ["kok", "nano", "mini", "pip", "poc", "esp"] }],
];

/** "Read all of our lines, as typed." */
const ALL_AS_TYPED: [string, string][] = [
  ["es", "sup"],
  ["es", "mini"],
  ["pt", "nano"],
];
/** "All of our lines after the rewrite": as typed plus fixed must cover every judged line. */
const ALL_IN_THE_END: [string, string][] = [
  ["es", "nano"],
  ["es", "pip"],
  ["ja", "sup"],
  ["it", "sup"],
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
  it.each(ALL_AS_TYPED)("%s: %s gets every line as typed", (lang, m) => {
    const r = languageTests(lang).models.find((x) => x.model === SHORT[m])!;
    expect(r.right).toBe(r.judged);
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
