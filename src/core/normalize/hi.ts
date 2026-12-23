// Hindi: numbers (either script's digits), rupees, dates, clock times and abbreviations in words.
import { toCardinal, toOrdinal } from "n2words/hi-IN";
import {
  abbreviations,
  asciiDigits,
  dates,
  phones,
  ratios,
  sayDigits,
} from "./shared";

const MONTHS =
  "जनवरी फ़रवरी मार्च अप्रैल मई जून जुलाई अगस्त सितंबर अक्टूबर नवंबर दिसंबर".split(" ");
const MONTH =
  "(?:जनवरी|फ़रवरी|फरवरी|मार्च|अप्रैल|मई|जून|जुलाई|अगस्त|सितंबर|सितम्बर|अक्टूबर|अक्तूबर|नवंबर|नवम्बर|दिसंबर|दिसम्बर)";
const DIGITS = "शून्य एक दो तीन चार पाँच छह सात आठ नौ".split(" ");
const NUM = "\\d+(?:,\\d+)*(?:\\.\\d+)?";
const B = "(?<![\\p{L}\\p{M}\\p{N}_.,])";
const E = "(?![\\p{L}\\p{M}\\p{N}_])";

const card = (n: number) => toCardinal(n);
/** 1947 is said in hundreds: उन्नीस सौ सैंतालीस. */
const year = (y: number): string =>
  y >= 1100 && y < 2000
    ? `${card(Math.floor(y / 100))} सौ${y % 100 ? ` ${card(y % 100)}` : ""}`
    : card(y);
const date = (d: number, m: number, y: number | null) =>
  `${d === 1 ? "एक" : card(d)} ${MONTHS[m - 1]}${y ? ` ${year(y)}` : ""}`;

const digitsOf = (s: string) => sayDigits(s, { digits: DIGITS });
function say(raw: string): string {
  const [whole, frac] = raw.replace(/,/g, "").split(".") as [string, string?];
  if (whole.length > 13 || /^0\d/.test(whole)) return digitsOf(raw);
  return `${card(Number(whole))}${frac ? ` दशमलव ${digitsOf(frac)}` : ""}`;
}
/** 1.5 लाख -> डेढ़ लाख, 2.5 -> ढाई, 3.5 -> साढ़े तीन */
function half(raw: string): string {
  const m = /^(\d+)\.5$/.exec(raw.replace(/,/g, ""));
  if (!m) return say(raw);
  const n = Number(m[1]);
  return n === 1 ? "डेढ़" : n === 2 ? "ढाई" : n === 0 ? "आधा" : `साढ़े ${card(n)}`;
}

function clock(h: number, m: number, baje: boolean): string {
  const o = baje ? " बजे" : "";
  if (m === 0) return `${card(h)}${o}`;
  // Not साढ़े पाँच: in our test every voice slurred साढ़े, and none slurred पाँच तीस.
  if (m === 30 && h <= 12)
    return `${h === 1 ? "डेढ़" : h === 2 ? "ढाई" : `${card(h)} तीस`}${o}`;
  if (m === 15 && h <= 12) return `सवा ${card(h)}${o}`;
  if (m === 45 && h <= 12) return `पौने ${card(h === 12 ? 1 : h + 1)}${o}`;
  return `${card(h)} बजकर ${card(m)} मिनट`;
}

const ORDINAL: Record<number, string> = {
  1: "पहल",
  2: "दूसर",
  3: "तीसर",
  4: "चौथ",
  6: "छठ",
};
const ordinal = (n: number, ending: string): string => {
  const v = /ी|ीं/.test(ending) ? "ी" : /े/.test(ending) ? "े" : "ा";
  if (ORDINAL[n]) return ORDINAL[n] + v;
  const masc = toOrdinal(n);
  return v === "ा" ? masc : masc.replace(/वाँ$/, v === "ी" ? "वीं" : "वें");
};

const UNITS: Record<string, string> = {
  "km/h": "किलोमीटर प्रति घंटा",
  "किमी/घंटा": "किलोमीटर प्रति घंटा",
  km: "किलोमीटर",
  "कि.मी.": "किलोमीटर",
  किमी: "किलोमीटर",
  cm: "सेंटीमीटर",
  सेमी: "सेंटीमीटर",
  mm: "मिलीमीटर",
  "km²": "वर्ग किलोमीटर",
  GHz: "गीगाहर्ट्ज़",
  Ghz: "गीगाहर्ट्ज़",
  m: "मीटर",
  kg: "किलोग्राम",
  "कि.ग्रा.": "किलोग्राम",
  किग्रा: "किलोग्राम",
  g: "ग्राम",
  ml: "मिलीलीटर",
  l: "लीटर",
  L: "लीटर",
  GB: "गीगाबाइट",
  MB: "मेगाबाइट",
};
const unitKeys = Object.keys(UNITS)
  .sort((a, b) => b.length - a.length)
  .map((u) => u.replace(/[.]/g, "\\."))
  .join("|");

const ABBR: [RegExp, string][] = [
  [/(?<![\p{L}\p{M}])डॉ(?:\.|॰)\s?/gu, "डॉक्टर "],
  [/(?<![\p{L}\p{M}])प्रो(?:\.|॰)\s?/gu, "प्रोफ़ेसर "],
  [/(?<![\p{L}\p{M}])नं(?:\.|॰)\s?(?=\d)/gu, "नंबर "],
  [/(?<![\p{L}\p{M}])पृ(?:\.|॰)\s?(?=\d)/gu, "पृष्ठ "],
];

const rupees = (raw: string): string => {
  const [whole, paise] = raw.replace(/,/g, "").split(".") as [string, string?];
  const p = paise ? Number(paise.padEnd(2, "0").slice(0, 2)) : 0;
  const n = Number(whole);
  return `${card(n)} ${n === 1 ? "रुपया" : "रुपये"}${p ? ` ${card(p)} पैसे` : ""}`;
};
const SCALE = "(?:हज़ार|हजार|लाख|करोड़|अरब)";

export function normalizeHi(input: string): string {
  let t = abbreviations(asciiDigits(input), ABBR).replace(
    /(?<=(?<!\d)\d{1,2}):\s(?=[0-5]\d(?!\d))/g,
    ":",
  );
  t = dates(t, { date });
  t = phones(t, (g) => g.map(digitsOf).join(", "), "प्लस");
  t = t
    .replace(
      /(?<![\p{N}:.,])([01]?\d|2[0-3]):([0-5]\d)(?![\d:])(\s?बजे)?/gu,
      (_s, h, m, b) => clock(Number(h), Number(m), !!b),
    )
    .replace(
      new RegExp(`(?:₹|रु(?:\\.|॰)|Rs\\.?)\\s?(${NUM})(\\s${SCALE})?${E}`, "gu"),
      (_s, n, scale: string | undefined) =>
        scale ? `${half(n)}${scale} रुपये` : rupees(n),
    )
    .replace(new RegExp(`${B}(${NUM})\\s?(?:₹|रु(?:\\.|॰))`, "gu"), (_s, n) =>
      rupees(n),
    )
    .replace(
      new RegExp(`\\$\\s?(${NUM})${E}`, "gu"),
      (_s, n) => `${say(n)} डॉलर`,
    )
    .replace(
      new RegExp(`${B}(${NUM})(?=\\s${SCALE}(?![\\p{L}\\p{M}]))`, "gu"),
      (_s, n) => half(n),
    )
    .replace(
      new RegExp(
        `${B}(\\d{1,3}(?:,000)?)\\s?(वां|वाँ|वीं|वें|ला|ली|ले|रा|री|रे|था|थी|थे|ठा|ठी|ठे)(?![\\p{L}\\p{M}])`,
        "gu",
      ),
      (_s, n, e) => ordinal(Number(n.replace(",", "")), e),
    )
    // Years: after a month, after सन, or before में, से, के
    .replace(
      new RegExp(`(?<=(?:${MONTH},?|सन्?|वर्ष|साल)\\s)(1[1-9]\\d\\d)${E}`, "gu"),
      (_s, y) => year(Number(y)),
    )
    .replace(
      /(?<![\p{L}\p{M}\p{N}.,])(1[1-9]\d\d)(?=\s(?:में|से|तक|के|की|का)(?![\p{L}\p{M}]))/gu,
      (_s, y) => year(Number(y)),
    )
    .replace(
      new RegExp(`${B}([-−])?(${NUM})\\s?%`, "gu"),
      (_s, neg, n) => `${neg ? "माइनस " : ""}${say(n)} प्रतिशत`,
    )
    .replace(
      new RegExp(`${B}([-−])?(${NUM})\\s?°\\s?C?${E}`, "gu"),
      (_s, neg, n) => `${neg ? "माइनस " : ""}${say(n)} डिग्री`,
    )
    .replace(
      new RegExp(`${B}(${NUM})\\s?(${unitKeys})${E}`, "gu"),
      (_s, n, u) => `${say(n)} ${UNITS[u]}`,
    )
    .replace(
      /(?<![\p{N}.,–-])(\d{1,4})\s?[–-]\s?(\d{1,4})(?![\p{N}–-]|[.,]\d)/gu,
      (s, a, b) =>
        Number(a) < Number(b) ? `${card(Number(a))} से ${card(Number(b))}` : s,
    );
  // "(Oravec, 1995)", "1978;"
  t = ratios(
    t.replace(/(?<![\p{L}\p{M}\p{N}.,])(1[1-9]\d\d)(?=\s?[);])/gu, (_s, y) =>
      year(Number(y)),
    ),
    " अनुपात ",
  );
  return t.replace(
    new RegExp(
      `(?<![\\p{L}\\p{N}_.,])([-−])?(${NUM})(?![\\p{L}\\p{N}_])`,
      "gu",
    ),
    (_s, neg, n) => `${neg ? "माइनस " : ""}${say(n)}`,
  );
}
