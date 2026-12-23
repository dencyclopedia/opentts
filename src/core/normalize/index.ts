import { normalizeAr } from "./ar";
import { normalizeDe } from "./de";
import { normalizeEn } from "./en";
import { normalizeEs } from "./es";
import { normalizeFr } from "./fr";
import { normalizeHi } from "./hi";
import { normalizeIt } from "./it";
import { normalizeJa } from "./ja";
import { normalizeKo } from "./ko";
import { normalizePt } from "./pt";
import { normalizeRu } from "./ru";

export { normalizeEn } from "./en";

const RULES: Record<string, (text: string) => string> = {
  ar: normalizeAr,
  de: normalizeDe,
  en: normalizeEn,
  es: normalizeEs,
  fr: normalizeFr,
  hi: normalizeHi,
  it: normalizeIt,
  ja: normalizeJa,
  ko: normalizeKo,
  pt: normalizePt,
  ru: normalizeRu,
};

/** Languages whose numbers, dates, times and prices are written out before a voice reads them. */
export const NORMALIZED_LANGUAGES = Object.keys(RULES);

/**
 * Normalize text for synthesis in `language` (BCP 47 tag or base code). The other languages pass
 * through unchanged: their numbers are left to the engine.
 */
export function normalize(text: string, language = "en"): string {
  const rules = RULES[language.split("-")[0]!.toLowerCase()];
  if (!rules) return text;
  return rules(
    text
      // Thin spaces between thousands (10 000) count as spaces.
      .replace(/(?<=\d)[\u2009\u202f](?=\d)/g, "\u00a0")
      // Wi-Fi standards: 802.11g is not a weight.
      .replace(
        /802\.11([a-z]{1,2})(?![a-z])/g,
        (_s, l: string) => `802.11 ${l.toUpperCase()}`,
      ),
  );
}
