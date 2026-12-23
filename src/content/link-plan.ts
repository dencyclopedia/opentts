// Which page deserves internal links, and why (docs/SEO.md §10). Two inputs per page:
//  - the search it is built for, with its monthly volume (SITE-PLAN.md §2.2 and Appendix A);
//  - what people who type that search want, read off the results page (docs/SEO.md §10.1).
// Volume decides how many links a page gets, intent decides from where. The header, the "Where next?"
// sentences (next-steps.ts) and tests/seo/links.test.ts all read this file.

/** What the visitor came to do.
 * tool: do a job now · language: speech in one language · model: judge one piece of software ·
 * browse: look through voices · compare: find the best model · support: nobody searches for it, it
 * backs up a claim (method, licences, privacy). */
export type Intent =
  "tool" | "language" | "model" | "browse" | "compare" | "support";
export type Tier = "high" | "mid" | "low" | "support";

export interface PlannedPage {
  intent: Intent;
  /** The search the page is built for. */
  search?: string;
  /** Average monthly searches in the country named; null: not measured. */
  volume?: number | null;
  country?: "US" | "IN" | "DE" | "ES" | "BR" | "FR";
}

/** Change a number here and the menus, the tiers and the tests follow. */
export const PLAN: Record<string, PlannedPage> = {
  "/": {
    intent: "tool",
    search: "text to speech free online",
    volume: 40500,
    country: "US",
  },
  "/de/": {
    intent: "tool",
    search: "text vorlesen lassen",
    volume: 6600,
    country: "DE",
  },
  "/es/": {
    intent: "tool",
    search: "texto a voz",
    volume: 5400,
    country: "ES",
  },
  "/pt/": {
    intent: "tool",
    search: "texto para voz",
    volume: 5400,
    country: "BR",
  },
  "/fr/": {
    intent: "tool",
    search: "synthèse vocale",
    volume: 1300,
    country: "FR",
  },

  "/voice-over-generator/": {
    intent: "tool",
    search: "ai voice over",
    volume: 8100,
    country: "US",
  },
  "/robot-voice-generator/": {
    intent: "tool",
    search: "robot voice generator",
    volume: 6600,
    country: "US",
  },
  "/read-pdf-aloud/": {
    intent: "tool",
    search: "read aloud pdf",
    volume: 3600,
    country: "US",
  },
  "/pronunciation/": {
    intent: "tool",
    search: "pronunciation generator",
    volume: 2900,
    country: "US",
  },
  "/audiobook-maker/": {
    intent: "tool",
    search: "audiobook maker",
    volume: 480,
    country: "US",
  },
  "/de/pdf-vorlesen-lassen/": {
    intent: "tool",
    search: "pdf vorlesen lassen",
    volume: 2400,
    country: "DE",
  },
  "/pt/ler-pdf-em-voz-alta/": {
    intent: "tool",
    search: "ler pdf em voz alta",
    volume: 1000,
    country: "BR",
  },
  "/es/leer-pdf-en-voz-alta/": {
    intent: "tool",
    search: "leer pdf en voz alta",
    volume: 720,
    country: "ES",
  },
  "/fr/pdf-en-audio/": {
    intent: "tool",
    search: "pdf en audio",
    volume: 140,
    country: "FR",
  },

  "/hindi-text-to-speech/": {
    intent: "language",
    search: "text to speech hindi",
    volume: 9900,
    country: "IN",
  },
  "/spanish-text-to-speech/": {
    intent: "language",
    search: "spanish text to speech",
    volume: 1300,
    country: "US",
  },
  "/japanese-text-to-speech/": {
    intent: "language",
    search: "japanese text to speech",
    volume: 1000,
    country: "US",
  },
  "/french-text-to-speech/": {
    intent: "language",
    search: "french text to speech",
    volume: 480,
    country: "US",
  },
  "/russian-text-to-speech/": {
    intent: "language",
    search: "russian text to speech",
    volume: 390,
    country: "US",
  },
  "/arabic-text-to-speech/": {
    intent: "language",
    search: "text to speech arabic",
    volume: 260,
    country: "US",
  },
  "/german-text-to-speech/": {
    intent: "language",
    search: "german text to speech",
    volume: 210,
    country: "US",
  },
  "/korean-text-to-speech/": {
    intent: "language",
    search: "korean text to speech",
    volume: 210,
    country: "US",
  },
  "/italian-text-to-speech/": {
    intent: "language",
    search: "italian text to speech",
    volume: 90,
    country: "US",
  },
  "/portuguese-text-to-speech/": {
    intent: "language",
    search: "portuguese text to speech",
    volume: 40,
    country: "US",
  },

  "/models/kokoro/": {
    intent: "model",
    search: "kokoro tts",
    volume: 2900,
    country: "US",
  },
  "/models/piper/": {
    intent: "model",
    search: "piper tts",
    volume: 1900,
    country: "US",
  },
  "/models/pocket-tts/": {
    intent: "model",
    search: "pocket tts",
    volume: 880,
    country: "US",
  },
  "/models/kittentts/": {
    intent: "model",
    search: "kitten tts",
    volume: 390,
    country: "US",
  },
  "/models/supertonic/": {
    intent: "model",
    search: "supertonic 3",
    volume: 170,
    country: "US",
  },
  "/models/phonon/": { intent: "model", search: "phonon tts", volume: null },

  "/voices/": {
    intent: "browse",
    search: "text to speech voices",
    volume: 2900,
    country: "US",
  },
  "/arena/": {
    intent: "compare",
    search: "open source tts",
    volume: 320,
    country: "US",
  },

  "/licenses/": { intent: "support" },
  "/methodology/": { intent: "support" },
  "/about/": { intent: "support" },
  "/privacy/": { intent: "support" },
  "/terms/": { intent: "support" },
};

export const TIER_FROM = { high: 1000, mid: 300 } as const;

export function tierOf(path: string): Tier {
  const p = PLAN[path];
  if (!p || p.intent === "support") return "support";
  const v = p.volume ?? 0;
  return v >= TIER_FROM.high ? "high" : v >= TIER_FROM.mid ? "mid" : "low";
}
export const volumeOf = (path: string): number => PLAN[path]?.volume ?? 0;

/** Pages whose job is to list the others. They link to every tier, most wanted first; a link from
 * anywhere else is a recommendation and has to be earned. */
export const HUBS = ["/", "/voices/", "/arena/"];

/** Pages outside the hubs and outside the language switch that link to a page, by its tier. */
export const LINK_BUDGET: Record<
  Exclude<Tier, "support">,
  { min: number; max: number }
> = {
  high: { min: 4, max: Infinity },
  mid: { min: 2, max: 10 },
  low: { min: 0, max: 3 },
};
/** Most links one "Where next?" block may give. */
export const MAX_NEXT_STEPS = 6;

export const byDemand = <T extends { href: string }>(links: T[]): T[] =>
  [...links].sort((a, b) => volumeOf(b.href) - volumeOf(a.href));
/** For the menus on every page: pages with little demand are one click further, in a hub. */
export const inMenu = (l: { href: string }): boolean =>
  ["high", "mid"].includes(tierOf(l.href));
