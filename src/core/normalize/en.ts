// English text normalization for synthesis: numbers, dates, times, money, percentages, units
// ranges, phone numbers and common abbreviations (PLAN.md §5.6). Rule-based and deliberately
// conservative: where a pattern is ambiguous (11/12/2026 is a day in November or in December) the
// numbers are read in the order written. Known gaps are listed in tests/unit/normalize.test.ts.
import {
  decimalToWords,
  digitsToWords,
  intToOrdinal,
  intToWords,
  yearToWords,
} from "./numbers";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const MONTH_ABBR: Record<string, number> = {
  jan: 0,
  feb: 1,
  mar: 2,
  apr: 3,
  jun: 5,
  jul: 6,
  aug: 7,
  sep: 8,
  sept: 8,
  oct: 9,
  nov: 10,
  dec: 11,
};

const monthIndex = (s: string): number => {
  const k = s.toLowerCase().replace(".", "");
  const full = MONTHS.findIndex((m) => m.toLowerCase() === k);
  return full >= 0 ? full : (MONTH_ABBR[k] ?? -1);
};
const clean = (s: string) => s.replace(/,/g, "");
const MONTH_RE =
  "(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|June?|July?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)";

const CURRENCY: Record<string, [string, string]> = {
  $: ["dollar", "cent"],
  "€": ["euro", "cent"],
  "£": ["pound", "penny"],
};
const plural = (n: number, w: string) =>
  n === 1 ? w : w === "penny" ? "pence" : `${w}s`;

const UNITS: Record<string, [string, string]> = {
  km: ["kilometer", "kilometers"],
  kg: ["kilogram", "kilograms"],
  cm: ["centimeter", "centimeters"],
  mm: ["millimeter", "millimeters"],
  kb: ["kilobyte", "kilobytes"],
  mb: ["megabyte", "megabytes"],
  gb: ["gigabyte", "gigabytes"],
  tb: ["terabyte", "terabytes"],
  hz: ["hertz", "hertz"],
  khz: ["kilohertz", "kilohertz"],
  ms: ["millisecond", "milliseconds"],
  mph: ["mile per hour", "miles per hour"],
  "km/h": ["kilometer per hour", "kilometers per hour"],
  mi: ["mile", "miles"],
  ft: ["foot", "feet"],
  lb: ["pound", "pounds"],
  lbs: ["pound", "pounds"],
  mg: ["milligram", "milligrams"],
  ml: ["milliliter", "milliliters"],
  min: ["minute", "minutes"],
  mins: ["minute", "minutes"],
  hr: ["hour", "hours"],
  hrs: ["hour", "hours"],
  sec: ["second", "seconds"],
  secs: ["second", "seconds"],
};

const ABBREVIATIONS: [RegExp, string][] = [
  [/\bMr\./g, "Mister"],
  [/\bMrs\./g, "Missus"],
  [/\bMs\./g, "Miss"],
  [/\bDr\./g, "Doctor"],
  [/\bProf\./g, "Professor"],
  [/\bJr\./g, "Junior"],
  [/\bSr\./g, "Senior"],
  [/\bvs\.?(?=\s)/gi, "versus"],
  [/\betc\./g, "et cetera"],
  [/\be\.g\./gi, "for example"],
  [/\bi\.e\./gi, "that is"],
  [/\bapprox\./gi, "approximately"],
];

const DAYS: Record<string, string> = {
  mon: "Monday",
  tue: "Tuesday",
  wed: "Wednesday",
  thu: "Thursday",
  fri: "Friday",
  sat: "Saturday",
  sun: "Sunday",
};
const day = (s: string) => DAYS[s.slice(0, 3).toLowerCase()]!;
const DAY_RE = "(?:Mon|Tues?|Wed|Thu(?:rs?)?|Fri|Sat|Sun)";

const FRACTIONS: Record<string, string> = {
  "1/2": "one half",
  "1/3": "one third",
  "2/3": "two thirds",
  "1/4": "one quarter",
  "3/4": "three quarters",
};

const isYear = (n: number) => n >= 1100 && n <= 2099;
/** "eighty" -> "eighties", "nineteen hundred" -> "nineteen hundreds". */
const pluralWord = (w: string) =>
  w.endsWith("y") ? `${w.slice(0, -1)}ies` : `${w}s`;

/** 8:00 -> "eight o'clock", 17:30 -> "seventeen thirty", 9:05 -> "nine oh five". */
function clock(h: number, min: number): string {
  if (min === 0)
    return h >= 1 && h <= 12
      ? `${intToWords(h)} o'clock`
      : `${intToWords(h)} hundred`;
  return `${intToWords(h)} ${min < 10 ? "oh " : ""}${intToWords(min)}`;
}

/** Patterns that must be recognised while they are still written in digits. */
function digitPatterns(input: string): string {
  // "No. 5", "#1"
  let t = input
    .replace(/\bNo\.\s?(?=\d)/g, "number ")
    .replace(/#(?=\d)/g, "number ");

  // Phone numbers, digit by digit: 555-1234, 555-123-4567, (555) 123-4567, 555.123.4567
  t = t.replace(
    /(?<![\w.–-])(?:\+?1[ .-])?(?:\(\d{3}\) ?|\d{3}[.-])?\d{3}-\d{4}(?![\w–-])|(?<![\w.–-])\d{3}\.\d{3}\.\d{4}(?![\w–-])/g,
    (m) => m.match(/\d+/g)!.map(digitsToWords).join(", "),
  );

  // Dates with slashes. Only a part above 12 tells the day from the month.
  t = t.replace(
    /(?<![\w/])(\d{1,2})\/(\d{1,2})\/(\d{4})(?![\w/])/g,
    (m, a, b, y) => {
      const [first, second] = [Number(a), Number(b)];
      const year = yearToWords(Number(y));
      const valid = (month: number, d: number) =>
        month >= 1 && month <= 12 && d >= 1 && d <= 31;
      if (second > 12 && valid(first, second))
        return `${MONTHS[first - 1]} ${intToOrdinal(second)}, ${year}`;
      if (first > 12 && valid(second, first))
        return `${MONTHS[second - 1]} ${intToOrdinal(first)}, ${year}`;
      return valid(first, second)
        ? `${intToWords(first)} ${intToWords(second)} ${year}`
        : m;
    },
  );
  t = t.replace(/(?<![\w/.])[123]\/[234](?![\w/])/g, (m) => FRACTIONS[m] ?? m);

  // Versions and addresses: 2.0.1
  t = t.replace(/(?<![\w.])\d+(?:\.\d+){2,}(?![\w])/g, (m) =>
    m
      .split(".")
      .map((n) => intToWords(Number(n)))
      .join(" point "),
  );

  // Ranges: 9:00-17:30, 9am-5pm, $5-$10, 2-3 days, 2019–2024. "3-2" (falling) is not a range.
  t = t
    .replace(/(\d:\d{2})\s?[–-]\s?(?=\d{1,2}:\d{2})/g, "$1 to ")
    .replace(/(\d\s?[ap]\.?m\.?)\s?[–-]\s?(?=\d)/gi, "$1 to ")
    .replace(/([$€£]\d[\d.,]*)\s?[–-]\s?(?=[$€£]\d)/g, "$1 to ")
    .replace(
      /(?<![\w$€£.,:/–-])(\d{1,4}(?:\.\d+)?)(?:-|\s?–\s?)(\d{1,4}(?:\.\d+)?)(?![\d–-]|[.,:/]\d)/g,
      (m, a, b) => {
        const [x, y] = [Number(a), Number(b)];
        if (x >= y || /^0\d/.test(a) || /^0\d/.test(b)) return m;
        return isYear(x) && isYear(y) && y - x < 300
          ? `${yearToWords(x)} to ${yearToWords(y)}`
          : `${a} to ${b}`;
      },
    );

  // Decades: 1980s, 2020s, '80s
  t = t.replace(/\b(1[1-9]\d0|20\d0)s\b/g, (_m, y) =>
    pluralWord(yearToWords(Number(y))),
  );
  t = t.replace(/(?:['’]|\b)([2-9]0)s\b/g, (_m, n) =>
    pluralWord(intToWords(Number(n))),
  );

  // Temperatures: -5°C
  t = t
    .replace(/(\d)\s?°\s?C\b/g, "$1 degrees Celsius")
    .replace(/(\d)\s?°\s?F\b/g, "$1 degrees Fahrenheit")
    .replace(/(\d)\s?°/g, "$1 degrees");
  return t;
}

/** "St." is Saint before a name and Street after one; weekday names; dots of short units. */
function wordAbbreviations(input: string): string {
  return input
    .replace(
      new RegExp(`\\b(${DAY_RE})\\.?\\s?[–-]\\s?(${DAY_RE})\\b\\.?`, "g"),
      (_m, a, b) => `${day(a)} to ${day(b)}`,
    )
    .replace(/\b(Tues?|Thu(?:rs?)?|Fri)\b(?:\.(?=,|\s+[a-z\d]))?/g, (_m, d) =>
      day(d),
    )
    .replace(/\bSt\.(?=\s+[A-Z])/g, "Saint")
    .replace(/(?<=[A-Za-z]\s)St\.(?=,|\s+[a-z])/g, "Street")
    .replace(/(?<=[A-Za-z]\s)St\.(?=\s*$)/g, "Street.");
}

export function normalizeEn(input: string): string {
  let t = wordAbbreviations(digitPatterns(input));

  // ISO dates: 2026-12-11 -> December eleventh, twenty twenty-six
  t = t.replace(/\b(\d{4})-(\d{2})-(\d{2})\b/g, (m, y, mo, d) => {
    const mi = Number(mo) - 1;
    if (mi < 0 || mi > 11 || Number(d) < 1 || Number(d) > 31) return m;
    return `${MONTHS[mi]} ${intToOrdinal(Number(d))}, ${yearToWords(Number(y))}`;
  });

  // "Dec 11, 2026", "December 11th", "Sept. 3"
  t = t.replace(
    new RegExp(
      `\\b(${MONTH_RE})\\.?\\s(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s(\\d{4}))?\\b`,
      "g",
    ),
    (m, mon, d, y) => {
      const mi = monthIndex(mon);
      if (mi < 0 || Number(d) < 1 || Number(d) > 31) return m;
      return `${MONTHS[mi]} ${intToOrdinal(Number(d))}${y ? `, ${yearToWords(Number(y))}` : ""}`;
    },
  );

  // Money with an optional scale word: $2.5 million, £1,200, $5.50
  t = t.replace(
    /([$€£])(\d[\d,]*(?:\.\d+)?)(\s?(?:thousand|million|billion|trillion))?/g,
    (_m, cur, num, scale) => {
      const [unit, minor] = CURRENCY[cur]!;
      const n = clean(num);
      if (scale) return `${decimalToWords(n)}${scale} ${unit}s`;
      const [whole, cents] = n.split(".");
      const w = Number(whole);
      let out = `${intToWords(w)} ${plural(w, unit)}`;
      if (cents && Number(cents) > 0) {
        const c = Number(cents.padEnd(2, "0").slice(0, 2));
        out += ` ${intToWords(c)} ${plural(c, minor)}`;
      }
      return out;
    },
  );

  // Times: 3:30 pm, 3:05 AM, 3 pm
  t = t.replace(
    /\b(\d{1,2}):(\d{2})\s?([ap])\.?m\.?(?=\W|$)/gi,
    (_m, h, mi, ap) => {
      const minutes = Number(mi);
      const mins =
        minutes === 0
          ? ""
          : minutes < 10
            ? ` oh ${intToWords(minutes)}`
            : ` ${intToWords(minutes)}`;
      return `${intToWords(Number(h))}${mins} ${ap.toLowerCase()} m`;
    },
  );
  t = t.replace(
    /\b(\d{1,2})\s?([ap])\.?m\.?(?=\W|$)/gi,
    (_m, h, ap) => `${intToWords(Number(h))} ${ap.toLowerCase()} m`,
  );

  // Clock times without am or pm: 8:00, 17:30 (not 1:23:45 or a score of 98:87)
  t = t.replace(/(?<![\d:])([01]?\d|2[0-3]):([0-5]\d)(?![\d:])/g, (_m, h, mi) =>
    clock(Number(h), Number(mi)),
  );

  // Percentages
  t = t.replace(
    /(-?\d[\d,]*(?:\.\d+)?)\s?%/g,
    (_m, n) => `${decimalToWords(clean(n))} percent`,
  );

  // Ordinals: 1st, 22nd, 103rd
  t = t.replace(/\b(\d+)(?:st|nd|rd|th)\b/g, (_m, n) =>
    intToOrdinal(Number(n)),
  );

  // Units after a number: 5 km, 12GB, 100 ms
  t = t.replace(
    /(\d[\d,]*(?:\.\d+)?)\s?(km\/h|km|kg|cm|mm|kb|mb|gb|tb|khz|hz|ms|mph|mi|ft|lbs?|mg|ml|mins?|hrs?|secs?)\b(?:\.(?=\s+[a-z]))?/gi,
    (_m, n, u) => {
      const [one, many] = UNITS[u.toLowerCase()]!;
      const value = Number(clean(n));
      return `${decimalToWords(clean(n))} ${value === 1 ? one : many}`;
    },
  );

  // Years in context ("in 1999", "since 2005", "of 1850")
  t = t.replace(
    /\b(in|since|until|by|from|of|during|circa|year)\s(1[1-9]\d{2}|20\d{2})\b/gi,
    (_m, p, y) => `${p} ${yearToWords(Number(y))}`,
  );

  // Remaining numbers: signs, thousands separators, decimals; leading zeros are read as digits.
  t = t.replace(
    /(-)?\b(\d[\d,]*(?:\.\d+)?)\b/g,
    (_m, neg, n, offset: number, whole: string) => {
      // A hyphen between two digits (phone numbers, ranges) is not a minus sign.
      const isMinus = neg && !/[\w]/.test(whole[offset - 1] ?? " ");
      const body = clean(n);
      const words = /^0\d/.test(body)
        ? digitsToWords(body)
        : decimalToWords(body);
      return neg ? (isMinus ? `minus ${words}` : `-${words}`) : words;
    },
  );

  for (const [re, rep] of ABBREVIATIONS) t = t.replace(re, rep);
  t = t.replace(/\s&\s/g, " and ");
  return t;
}
