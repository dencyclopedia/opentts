// Arabic: numbers (either set of digits), dates, clock times, prices and abbreviations in words.
import { toCardinal, toOrdinal } from "n2words/ar-SA";
import {
  type Context,
  type Gender,
  asciiDigits,
  context,
  dates,
  phones,
  previousWord,
  ratios,
  sayDigits,
} from "./shared";

const MONTHS =
  "يناير فبراير مارس أبريل مايو يونيو يوليو أغسطس سبتمبر أكتوبر نوفمبر ديسمبر".split(
    " ",
  );
const MONTH =
  "(?:يناير|فبراير|مارس|أبريل|ابريل|إبريل|مايو|يونيو|يوليو|أغسطس|اغسطس|سبتمبر|أكتوبر|اكتوبر|نوفمبر|ديسمبر|كانون الثاني|شباط|آذار|نيسان|أيار|حزيران|تموز|آب|أيلول|تشرين الأول|تشرين الثاني|كانون الأول)";
const DIGITS = "صفر واحد اثنان ثلاثة أربعة خمسة ستة سبعة ثمانية تسعة".split(
  " ",
);
const digitsOf = (s: string) => sayDigits(s, { digits: DIGITS });
const NUM = "\\d+(?:,\\d{3})*(?:\\.\\d+)?";
/** و, ب, ل and ف are written onto the number: و3 أقلام. */
const B = "(?<![\\p{N}_.,]|[^\\P{L}وبلف]|\\p{L}[وبلف])";

const GENITIVE_BEFORE =
  /^[وف]?(?:في|من|إلى|على|عن|منذ|حتى|بعد|قبل|[لب]?عام|[لب]?سنة|لمدة|خلال|نحو|حوالي|بين|يقارب)$/u;
/** After 3-10 the number takes the other gender of the noun; plurals in -ات are mostly feminine. */
const gender = (after: string): Gender => {
  const w = /^\s+(\p{L}+)/u.exec(after)?.[1] ?? "";
  return /(?:ات|ة|سنوات|ليال|ليالي)$/u.test(w) &&
    !/^(?:دولارات|يوروهات|كيلومترات|كيلوغرامات|سنتيمترات|أمتار|باصات|مطارات|اختبارات|قرارات|مرات)$/u.test(
      w,
    )
    ? "f"
    : "m";
};
const card = (n: number, c?: Context, g?: Gender): string =>
  toCardinal(n, {
    gender:
      (g ?? (c ? gender(c.after) : "m")) === "f" ? "feminine" : "masculine",
    case:
      c && GENITIVE_BEFORE.test(previousWord(c)) ? "genitive" : "nominative",
  });
const year = (y: number) => toCardinal(y, { case: "genitive" });
const say = (raw: string, c?: Context, g?: Gender): string => {
  const [whole, frac] = raw.replace(/,/g, "").split(".") as [string, string?];
  if (whole.length > 15 || /^0\d/.test(whole)) return digitsOf(raw);
  const w = card(Number(whole), c, g);
  if (!frac) return w;
  return `${w} فاصلة ${frac.length <= 2 && !frac.startsWith("0") ? card(Number(frac)) : digitsOf(frac)}`;
};

const day = (d: number) =>
  d === 1 ? "الأول" : toOrdinal(d, { case: "genitive" });
const date = (d: number, m: number, y: number | null) =>
  `${day(d)} من ${MONTHS[m - 1]}${y ? ` عام ${year(y)}` : ""}`;

function clock(h: number, m: number): string {
  if (h === 0 || h === 24)
    return m ? `الثانية عشرة ${rest(m)}` : "الثانية عشرة";
  if (m === 45) return `${hour(h === 23 ? 12 : h + 1)} إلا ربعا`;
  return `${hour(h)}${m ? ` ${rest(m)}` : ""}`;
}
const hour = (h: number) =>
  h === 1
    ? "الواحدة"
    : h > 12 && h < 20
      ? toOrdinal(h, { gender: "feminine" })
      : toOrdinal(h, { gender: "feminine" });
const rest = (m: number) =>
  m === 30
    ? "والنصف"
    : m === 15
      ? "والربع"
      : m === 20
        ? "والثلث"
        : m <= 10
          ? `و${card(m, undefined, "f")} دقائق`
          : `و${card(m, undefined, "f")} دقيقة`;

/** 3 دولارات but 25 دولارا and 100 دولار. */
const counted = (n: number, one: string, plural: string, tamyiz: string) => {
  const t = n % 100;
  return t >= 3 && t <= 10 ? plural : t >= 11 ? tamyiz : one;
};
const UNITS: [string, string, string, string, Gender][] = [
  [
    "كم/س",
    "كيلومتر في الساعة",
    "كيلومترات في الساعة",
    "كيلومترا في الساعة",
    "m",
  ],
  ["كم", "كيلومتر", "كيلومترات", "كيلومترا", "m"],
  ["km", "كيلومتر", "كيلومترات", "كيلومترا", "m"],
  ["كم²", "كيلومتر مربع", "كيلومترات مربعة", "كيلومترا مربعا", "m"],
  ["م", "متر", "أمتار", "مترا", "m"],
  ["سم", "سنتيمتر", "سنتيمترات", "سنتيمترا", "m"],
  ["cm", "سنتيمتر", "سنتيمترات", "سنتيمترا", "m"],
  ["كغم", "كيلوغرام", "كيلوغرامات", "كيلوغراما", "m"],
  ["كغ", "كيلوغرام", "كيلوغرامات", "كيلوغراما", "m"],
  ["كجم", "كيلوغرام", "كيلوغرامات", "كيلوغراما", "m"],
  ["kg", "كيلوغرام", "كيلوغرامات", "كيلوغراما", "m"],
  ["$", "دولار", "دولارات", "دولارا", "m"],
  ["€", "يورو", "يورو", "يورو", "m"],
  ["ر.س", "ريال", "ريالات", "ريالا", "m"],
  ["ج.م", "جنيه", "جنيهات", "جنيها", "m"],
  ["د.إ", "درهم", "دراهم", "درهما", "m"],
  ["£", "جنيه", "جنيهات", "جنيها", "m"],
];

export function normalizeAr(input: string): string {
  let t = asciiDigits(input)
    .replace(/(?<=\d)٬(?=\d{3})/g, ",")
    .replace(/(?<=\d)٫(?=\d)/g, ".")
    .replace(/٪/g, "%")
    .replace(/(?<!\p{L}|\p{L}\.)د\.\s+(?=\p{L})/gu, "الدكتور ")
    .replace(/(?<!\p{L})أ\.\s?د\.\s*(?=\p{L})/gu, "الأستاذ الدكتور ");
  t = dates(t, { date });
  t = phones(t, (g) => g.map(digitsOf).join("، "), "زائد");
  t = t
    .replace(
      new RegExp(
        `${B}(\\d{1,2})\\s(${MONTH})(?!\\p{L})(?:\\s(?:عام\\s|سنة\\s)?(\\d{4})(?!\\d))?`,
        "gu",
      ),
      (s, d, m, y) =>
        Number(d) < 1 || Number(d) > 31
          ? s
          : `${day(Number(d))} من ${m}${y ? ` عام ${year(Number(y))}` : ""}`,
    )
    .replace(
      /(?<![\p{N}:.,])([01]?\d|2[0-3]):([0-5]\d)(?![\d:])/gu,
      (_s, h, m) => clock(Number(h), Number(m)),
    )
    .replace(/(?<=(?:^|\s)و?الساعة\s)(\d{1,2})(?![\p{N}:.,])/gu, (_s, h) =>
      Number(h) >= 1 && Number(h) <= 23 ? hour(Number(h)) : _s,
    )
    .replace(/(?<=(?:^|\s)[ولفب]{0,2}(?:عام|سنة)\s)(\d{4})(?!\d)/gu, (_s, y) =>
      year(Number(y)),
    )
    // "في سبتمبر 2017", "(جيمس، 1995)", "السنة المالية 2005 وحدد"
    .replace(
      new RegExp(`(?<=${MONTH}\\s)(1[1-9]\\d\\d|20\\d\\d)(?!\\d)`, "gu"),
      (_s, y) => year(Number(y)),
    )
    .replace(
      /(?<![\p{L}\p{N}.,])(19\d\d|20[0-4]\d)(?!\d|[.,]\d|\s?[%$€£]|\s(?:كم|م|متر|دولار|ريال))/gu,
      (_s, y) => year(Number(y)),
    )
    .replace(
      /(?<![\p{L}\p{N}.,])(1[1-8]\d\d)(?=\s?(?:[.,،؛)؟!:](?!\d)|$))/gmu,
      (_s, y) => year(Number(y)),
    )
    .replace(/(?<=(?<!\d)(?:1\d|20)\d\d)\sم(?!\p{L})/gu, " ميلادي");
  for (const [u, one, many, tamyiz, g] of UNITS) {
    const key = u.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
    const words = (n: string, c: Context) => {
      const v = Number(n.replace(/,/g, ""));
      return `${say(n, c, g)} ${Number.isInteger(v) ? counted(v, one, many, tamyiz) : one}`;
    };
    t = t.replace(
      new RegExp(`${B}(${NUM})\\s?${key}(?!\\p{L})`, "gu"),
      (s, n, at: number, all: string) => words(n, context(all, at, s.length)),
    );
    if (/[$€£]/.test(u))
      t = t.replace(
        new RegExp(`${key}\\s?(${NUM})`, "gu"),
        (s, n, at: number, all: string) => words(n, context(all, at, s.length)),
      );
  }
  return ratios(t, " إلى ")
    .replace(
      new RegExp(`${B}(${NUM})\\s?%`, "gu"),
      (_s, n) => `${say(n)} بالمئة`,
    )
    .replace(
      /(?<![\p{N}.,–-])(\d{1,4})\s?[–-]\s?(\d{1,4})(?![\p{N}–-]|[.,]\d)/gu,
      (s, a, b) =>
        Number(a) < Number(b)
          ? `${card(Number(a))} إلى ${toCardinal(Number(b), { case: "genitive" })}`
          : s,
    )
    .replace(
      new RegExp(`${B}([-−])?(${NUM})(?![\\p{L}\\p{N}_])`, "gu"),
      (s, neg, n, at: number, all: string) =>
        `${neg ? "ناقص " : ""}${say(n, context(all, at, s.length))}`,
    );
}
