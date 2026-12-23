// The steps every European language file here goes through: find a pattern that is written in digits
// (a price, a date, a time, a phone number), and let the language put it into words. What a pattern
// means is decided once, here; how it is said is decided in es.ts, fr.ts and so on. Rules are
// conservative: digits glued to letters (MP3, B2) and anything not recognised stay as written.

export type Gender = "m" | "f" | "n";
/** [singular, plural], or [one, few, many] in Russian. */
export type Forms = readonly string[];

export interface Unit {
  forms: Forms;
  gender?: Gender;
}
export interface Currency extends Unit {
  /** Cents, or null when the currency has none in everyday use. */
  minor: Unit | null;
}

/** What stands around a match, for agreement. */
export interface Context {
  /** Text before and after the match. */
  before: string;
  after: string;
}

export interface Language {
  /** Separator that groups thousands in this language ("." or "," or none besides the space). */
  thousands: "." | "," | "";
  /** "," with three digits after it is read as a thousands mark too (Latin American Spanish). */
  commaThousands?: boolean;
  /** Whole number in words. `next` is the word that follows (for "un", "una", "две"). */
  cardinal(n: number, ctx: Context, gender?: Gender): string;
  /** Decimals: the digits after the mark, and which mark was written. */
  decimal(whole: number, digits: string, mark: string, ctx: Context): string;
  digits: readonly string[];
  minus: string;
  plus: string;
  equals: string;
  /** "2–3": the word between, with its spaces. */
  to: string;
  /** "3:2", "6-6": the word between, when it is not the one of a range. */
  ratio?: string;
  and: string;
  /** Day, month (1-12), year or null. */
  date(d: number, m: number, y: number | null, ctx: Context): string;
  time(h: number, min: number, ctx: Context, suffix: string): string;
  /** Written after a time and swallowed by it: "Uhr", "h". A regular expression source. */
  timeSuffix?: string;
  phone?(groups: string[]): string;
  currencies: Record<string, Currency>;
  /** Between the amount and the cents. */
  moneyAnd: string;
  /** "de" in "un millón de euros"; empty when the language puts nothing there. */
  scaleOf(unit: string): string;
  /** Scale words that may stand between the number and the currency. Regular expression source. */
  scales: string;
  units: Record<string, Unit>;
  percent(n: number | null): string;
  degrees: Unit;
  celsius: string;
  fahrenheit: string;
  /** Singular or plural for `n` (null = a decimal number). */
  form(forms: Forms, n: number | null): string;
}

export const L0 = "(?<![\\p{L}\\p{N}_])";
export const R0 = "(?![\\p{L}\\p{N}_])";
const SP = "[ \\u00a0\\u202f]";
/** A number as people write it: 1250 · 1.250,50 · 1 250,50 · 1,250.50 */
export const NUM = `(?:\\d{1,3}(?:${SP}\\d{3})+(?:[.,]\\d+)?(?!\\d)|\\d+(?:[.,]\\d+)*)`;

/** 0-9 for digits of other scripts (२, ٥, full-width ５). */
export function asciiDigits(text: string): string {
  return text.replace(/\p{Nd}/gu, (ch) => {
    const cp = ch.codePointAt(0)!;
    if (cp < 128) return ch;
    let zero = cp;
    while (cp - zero < 9 && /\p{Nd}/u.test(String.fromCodePoint(zero - 1)))
      zero--;
    return String(cp - zero);
  });
}

export const context = (
  text: string,
  offset: number,
  length: number,
): Context => ({
  before: text.slice(0, offset),
  after: text.slice(offset + length),
});
export const NO_CONTEXT: Context = { before: "", after: "" };

/** The word right after a match, or after the range it opens ("2 a 3 vezes"); "" when none does. */
export const nextWord = (c: Context): string =>
  /^(?:[ \u00a0\u202f](?:a|à|bis)[ \u00a0\u202f]\d+)?[ \u00a0\u202f]+([\p{L}\p{M}]+)/u.exec(
    c.after,
  )?.[1] ?? "";
export const previousWord = (c: Context): string =>
  /([\p{L}\p{M}.]+)[ \u00a0]*$/u.exec(c.before)?.[1] ?? "";

export interface Parsed {
  whole: number;
  /** Digits after the decimal mark, or null. */
  frac: string | null;
  mark: string;
}

/**
 * Which mark is the decimal one? With both, the last. With one: three digits behind it make it a
 * thousands mark if that is how the language (or, for prices, anyone) writes it.
 */
export function parseNumber(
  raw: string,
  lang: Pick<Language, "thousands" | "commaThousands">,
  money = false,
): Parsed | null {
  const s = raw.replace(new RegExp(SP, "g"), "");
  const marks = s.match(/[.,]/g) ?? [];
  if (!marks.length) return { whole: Number(s), frac: null, mark: "" };
  const last = marks[marks.length - 1]!;
  const kinds = new Set(marks);
  const groups = (t: string) => /^\d{1,3}([.,]\d{3})+$/.test(t);
  const plain = (t: string) => Number(t.replace(/[.,]/g, ""));
  if (kinds.size === 2) {
    const at = s.lastIndexOf(last);
    const head = s.slice(0, at);
    return groups(head)
      ? { whole: plain(head), frac: s.slice(at + 1), mark: last }
      : null;
  }
  const spaced = s !== raw;
  const thousands =
    groups(s) &&
    !s.startsWith("0") &&
    !spaced &&
    (marks.length > 1 ||
      money ||
      last === lang.thousands ||
      (last === "," && !!lang.commaThousands));
  if (thousands) return { whole: plain(s), frac: null, mark: "" };
  if (marks.length > 1) return null;
  const [a, b] = s.split(last) as [string, string];
  return { whole: Number(a), frac: b, mark: last };
}

const SAFE = 1e15;

/** Any number in words; what cannot be parsed (versions, lists) is read group by group. */
export function sayNumber(
  raw: string,
  lang: Language,
  ctx: Context,
  gender?: Gender,
  money = false,
): string {
  const p = parseNumber(raw, lang, money);
  if (!p)
    return raw
      .split(/[.,]/)
      .map((n) => lang.cardinal(Number(n), NO_CONTEXT))
      .join(raw.includes(".") && !raw.includes(",") ? " " : ", ");
  if (p.whole >= SAFE || (/^0\d/.test(raw) && p.frac === null))
    return sayDigits(raw, lang);
  return p.frac === null || /^0+$/.test(p.frac)
    ? lang.cardinal(p.whole, ctx, gender)
    : lang.decimal(p.whole, p.frac, p.mark, ctx);
}

export const sayDigits = (s: string, lang: Pick<Language, "digits">): string =>
  [...s.replace(/\D/g, "")].map((d) => lang.digits[Number(d)]!).join(" ");

/** "3,14": two digits as a number, more (or a leading zero) one by one. */
export function fraction(
  digits: string,
  lang: Pick<Language, "digits">,
  say: (n: number) => string,
): string {
  return digits.length <= 2 && !digits.startsWith("0")
    ? say(Number(digits))
    : sayDigits(digits, lang);
}

const isYear = (n: number) => n >= 1000 && n <= 2100;
const validDate = (d: number, m: number) =>
  d >= 1 && d <= 31 && m >= 1 && m <= 12;
const fullYear = (y: string) =>
  y.length === 2 ? Number(y) + (Number(y) < 50 ? 2000 : 1900) : Number(y);
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
const longestFirst = (keys: string[]) =>
  keys
    .sort((a, b) => b.length - a.length)
    .map(escape)
    .join("|");

export function dates(input: string, lang: Pick<Language, "date">): string {
  return input
    .replace(
      new RegExp(
        `${L0}(\\d{4})([-/.])(\\d{1,2})\\2(\\d{1,2})${R0}(?![-/]|[.,]\\d)`,
        "gu",
      ),
      (s, y, _mark, m, d, at: number, all: string) =>
        validDate(Number(d), Number(m))
          ? lang.date(
              Number(d),
              Number(m),
              Number(y),
              context(all, at, s.length),
            )
          : s,
    )
    .replace(
      new RegExp(
        `(?<![\\p{L}\\p{N}_.,/-])(\\d{1,2})([./-])(\\d{1,2})\\2(\\d{4}|\\d{2})(?![\\p{L}\\p{N}_/-]|[.,]\\d)`,
        "gu",
      ),
      (s, a, sep, b, y, at: number, all: string) => {
        if (y.length === 2 && sep === "-") return s;
        let [d, m] = [Number(a), Number(b)];
        if (m > 12 && d <= 12) [d, m] = [m, d];
        return validDate(d, m)
          ? lang.date(d, m, fullYear(y), context(all, at, s.length))
          : s;
      },
    );
}

/** Phone numbers: a leading + or 0, or groups joined by hyphens. Never dates, years or prices. */
export function phones(
  input: string,
  say: (groups: string[]) => string,
  plus: string,
): string {
  return input.replace(
    /(?<![\p{L}\p{N}_.,:$€£¥₽₹/-])(\+?\(?\d(?:[\d ()\u00a0\u202f./-]*\d)?)(?![\p{L}\p{N}_%€$£¥₽₹:]|[.,-]\d|[ \u00a0\u202f][€$£¥₽₹%])/gu,
    (s) => {
      const groups = s.match(/\d+/g)!;
      const n = groups.join("").length;
      if (n < 7 || n > 15) return s;
      const hyphen =
        /\d-\d/.test(s) &&
        groups.length > 1 &&
        groups.at(-1)!.length >= 3 &&
        !(groups.length === 2 && groups.every((g) => isYear(Number(g))));
      // 612 34 56 78: thousands always come in threes, so this is not one number.
      const uneven =
        groups.length >= 3 &&
        groups[0]!.length === 3 &&
        !groups.slice(1).every((g) => g.length === 3);
      const zero = /^\(?0/.test(s) && (groups.length > 1 || n >= 9);
      if (
        /^\d+[.,]\d+$/.test(s) ||
        !(s.startsWith("+") || zero || hyphen || uneven)
      )
        return s;
      return (s.startsWith("+") ? `${plus} ` : "") + say(groups);
    },
  );
}

function times(input: string, lang: Language): string {
  const suffix = lang.timeSuffix
    ? `(?:${SP}?(${lang.timeSuffix})(?![\\p{L}\\p{N}]))?`
    : "()";
  return input
    .replace(
      /(\d(?::\d{2}|\s?h(?:\s?\d{2})?))\s?[–-]\s?(?=\d{1,2}(?::\d{2}|\s?h))/g,
      `$1${lang.to}`,
    )
    .replace(
      new RegExp(
        `(?<![\\p{L}\\p{N}_:.,])([01]?\\d|2[0-4]):([0-5]\\d)(?![\\d:])${suffix}`,
        "gu",
      ),
      (s, h, m, suf: string | undefined, at: number, all: string) =>
        lang.time(
          Number(h),
          Number(m),
          context(all, at, s.length),
          (suf ?? "").toLowerCase(),
        ),
    );
}

function amount(
  raw: string,
  scale: string | undefined,
  cur: Currency,
  lang: Language,
  ctx: Context,
): string {
  if (scale) {
    const of = lang.scaleOf(lang.form(cur.forms, 1000000));
    return `${sayNumber(raw, lang, { before: ctx.before, after: ` ${scale}` })} ${scale}${of}${lang.form(cur.forms, 1000000)}`;
  }
  const p = parseNumber(raw, lang, true);
  const minor = cur.minor;
  if (!p || (p.frac !== null && (p.frac.length > 2 || !minor))) {
    return `${sayNumber(raw, lang, NO_CONTEXT, cur.gender, true)} ${lang.form(cur.forms, null)}`;
  }
  const inner = { before: ctx.before, after: ` ${cur.forms[0]}` };
  const cents = p.frac === null ? 0 : Number(p.frac.padEnd(2, "0"));
  const unit = lang.form(cur.forms, p.whole);
  const of =
    p.whole >= 1e6 && p.whole % 1e6 === 0 && lang.scaleOf(unit)
      ? lang.scaleOf(unit)
      : " ";
  const main = `${lang.cardinal(p.whole, inner, cur.gender ?? "m")}${of}${unit}`;
  if (!cents || !minor) return main;
  const small = `${lang.cardinal(cents, { before: ctx.before, after: ` ${minor.forms[0]}` }, minor.gender ?? "m")} ${lang.form(minor.forms, cents)}`;
  return p.whole === 0 ? small : `${main}${lang.moneyAnd}${small}`;
}

function money(input: string, lang: Language): string {
  const signs = longestFirst(Object.keys(lang.currencies));
  const scale = `(?:${SP}?(${lang.scales})(?![\\p{L}\\p{N}]))?`;
  return input
    .replace(
      new RegExp(`(\\d)\\s?[–-]\\s?(?=(?:${signs})${SP}?\\d)`, "gu"),
      `$1${lang.to}`,
    )
    .replace(
      new RegExp(
        `(?<![\\p{L}\\p{N}])(${signs})${SP}?(${NUM})${scale}(?![\\p{L}\\p{N}])`,
        "gu",
      ),
      (s, c, n, sc: string | undefined, at: number, all: string) =>
        amount(n, sc, lang.currencies[c]!, lang, context(all, at, s.length)),
    )
    .replace(
      new RegExp(
        `(?<![\\p{L}\\p{N}_.,])(${NUM})${scale}${SP}?(${signs})(?![\\p{L}\\p{N}])`,
        "gu",
      ),
      (s, n, sc: string | undefined, c, at: number, all: string) =>
        amount(n, sc, lang.currencies[c]!, lang, context(all, at, s.length)),
    );
}

function measures(input: string, lang: Language): string {
  const value = (raw: string) => {
    const p = parseNumber(raw, lang);
    return p && p.frac === null ? p.whole : null;
  };
  const before = "(?<![\\p{L}\\p{N}_.,])";
  const sign = (neg: string | undefined) => (neg ? `${lang.minus} ` : "");
  const say = (raw: string, u: Unit, ctx: Context) =>
    `${sayNumber(raw, lang, { before: ctx.before, after: ` ${u.forms[0]}` }, u.gender ?? "m")} ${lang.form(u.forms, value(raw))}`;
  return input
    .replace(
      new RegExp(
        `${before}([-−])?(${NUM})${SP}?°(?:${SP}?([CF])(?!\\p{L}))?`,
        "gu",
      ),
      (s, neg, n, k: string | undefined, at: number, all: string) =>
        `${sign(neg)}${say(n, lang.degrees, context(all, at, s.length))}${k === "C" ? ` ${lang.celsius}` : k === "F" ? ` ${lang.fahrenheit}` : ""}`,
    )
    .replace(
      new RegExp(`${before}([-−])?(${NUM})${SP}?%`, "gu"),
      (s, neg, n, at: number, all: string) =>
        `${sign(neg)}${sayNumber(n, lang, { before: context(all, at, s.length).before, after: "" }, "m")} ${lang.percent(value(n))}`,
    )
    .replace(
      new RegExp(
        `${before}([-−])?(${NUM})${SP}?(${longestFirst(Object.keys(lang.units))})(?![\\p{L}\\p{N}/])(?:\\.(?=\\s+\\p{Ll}))?`,
        "gu",
      ),
      (s, neg, n, u, at: number, all: string) =>
        `${sign(neg)}${say(n, lang.units[u]!, context(all, at, s.length))}`,
    );
}

function ranges(input: string, to: string): string {
  return input.replace(
    /(?<![\p{L}\p{N}_.,:–-])(\d{1,4}(?:[.,]\d+)?)(?:-|\s?–\s?)(\d{1,4}(?:[.,]\d+)?)(?![\p{N}–-]|[.,:]\d)/gu,
    (s, a: string, b: string) => {
      const n = (x: string) => Number(x.replace(",", "."));
      return n(a) < n(b) && !/^0\d/.test(a) && !/^0\d/.test(b)
        ? `${a}${to}${b}`
        : s;
    },
  );
}

function sums(input: string, lang: Language): string {
  return input
    .replace(/(\d)\s?\+\s?(?=\d)/g, `$1 ${lang.plus} `)
    .replace(/(\d)\s?=\s?(?=[\d-])/g, `$1 ${lang.equals} `);
}

/** 3:2 and 6-6; clock times and ranges have been read by now. */
export function ratios(input: string, word: string): string {
  return input.replace(
    /(?<![\p{L}\p{N}_.,:–-])(\d{1,3})([:–-])(\d{1,3})(?![\p{L}\p{N}:–-]|[.,]\d)/gu,
    (s, a, mark, b) =>
      // 10-60 that is still here is a range in a language that keeps the hyphen.
      mark === ":" || (Number(a) >= Number(b) && a.length < 3)
        ? `${a}${word}${b}`
        : s,
  );
}

/** Every Roman numeral of a list: "siglos XI, XII y XIII". */
export const romanList = (
  text: string,
  list: RegExp,
  say: (n: number) => string,
): string =>
  text.replace(list, (s) =>
    s.replace(/(?<![\p{L}\p{N}])[IVX]+(?![\p{L}\p{N}])/gu, (r) => {
      const n = roman(r);
      return n ? say(n) : r;
    }),
  );

/** Everything that is still in digits after a language's own patterns. */
export function numbers(input: string, lang: Language): string {
  let t = phones(
    dates(input, lang),
    (g) =>
      lang.phone ? lang.phone(g) : g.map((x) => sayDigits(x, lang)).join(", "),
    lang.plus,
  );
  t = measures(money(times(t, lang), lang), lang);
  t = sums(ratios(ranges(t, lang.to), lang.ratio ?? lang.to), lang);
  return t
    .replace(
      new RegExp(
        `(?<![\\p{L}\\p{N}_.,])([-−])?(${NUM})(?![\\p{L}\\p{N}_])`,
        "gu",
      ),
      (s, neg, n, at: number, all: string) => {
        const ctx = context(all, at, s.length);
        const minus = neg && !/[\p{L}\p{N}]$/u.test(ctx.before);
        return `${neg ? (minus ? `${lang.minus} ` : neg) : ""}${sayNumber(n, lang, ctx)}`;
      },
    )
    .replace(/\s&\s/g, ` ${lang.and} `);
}

/** Value of a Roman numeral up to 39 (I, V, X), or null when it is not written the standard way. */
export function roman(s: string): number | null {
  if (!/^X{0,3}(?:IX|IV|V?I{0,3})$/.test(s) || !s) return null;
  const v: Record<string, number> = { I: 1, V: 5, X: 10 };
  return [...s].reduce(
    (n, c, i) => n + (v[c]! < (v[s[i + 1] ?? ""] ?? 0) ? -v[c]! : v[c]!),
    0,
  );
}

export const abbreviations = (
  text: string,
  list: readonly (readonly [RegExp, string])[],
): string => list.reduce((t, [re, to]) => t.replace(re, to), text);
