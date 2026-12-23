// Russian forms: numbers, fractions and unit names in all six cases. No guessing here; which case a
// sentence asks for is decided in ru.ts.
import { toOrdinal } from "n2words/ru-RU";
import type { Gender } from "./shared";

/** Nominative, genitive, dative, accusative, instrumental, prepositional. */
export type Case = "n" | "g" | "d" | "a" | "i" | "p";
const AT: Record<Case, number> = { n: 0, g: 1, d: 2, a: 3, i: 4, p: 5 };

/** 1 рубль, 2 рубля, 5 рублей. */
export const few = (n: number): 0 | 1 | 2 => {
  const t = n % 100;
  if (t >= 11 && t <= 14) return 2;
  return n % 10 === 1 ? 0 : n % 10 >= 2 && n % 10 <= 4 ? 1 : 2;
};

const ONE: Record<Gender, string[]> = {
  m: "один одного одному один одним одном".split(" "),
  f: "одна одной одной одну одной одной".split(" "),
  n: "одно одного одному одно одним одном".split(" "),
};
/** пять, пяти, пяти, пять, пятью, пяти. */
const soft = (w: string, stem = w.slice(0, -1), i = `${w}ю`) => [
  w,
  `${stem}и`,
  `${stem}и`,
  w,
  i,
  `${stem}и`,
];
/** пятьдесят, пятидесяти, пятьюдесятью. */
const tens = (first: string, stem = first.slice(0, -1)) => {
  const g = `${stem}идесяти`;
  const n = `${first}десят`;
  return [n, g, g, n, `${first}юдесятью`, g];
};
/** пятьсот, пятисот, пятистам, пятьюстами, пятистах. */
const hundreds = (first: string, stem = first.slice(0, -1)) => {
  const n = `${first}сот`;
  return [
    n,
    `${stem}исот`,
    `${stem}истам`,
    n,
    `${first}юстами`,
    `${stem}истах`,
  ];
};
const flat = (n: string, rest: string) => [n, rest, rest, n, rest, rest];

const WORDS: Record<number, string[]> = {
  2: "два двух двум два двумя двух".split(" "),
  3: "три трёх трём три тремя трёх".split(" "),
  4: "четыре четырёх четырём четыре четырьмя четырёх".split(" "),
  5: soft("пять"),
  6: soft("шесть"),
  7: soft("семь"),
  8: soft("восемь", "восьм"),
  9: soft("девять"),
  10: soft("десять"),
  40: flat("сорок", "сорока"),
  50: tens("пять"),
  60: tens("шесть"),
  70: tens("семь"),
  80: tens("восемь", "восьм"),
  90: flat("девяносто", "девяноста"),
  100: flat("сто", "ста"),
  200: "двести двухсот двумстам двести двумястами двухстах".split(" "),
  300: "триста трёхсот трёмстам триста тремястами трёхстах".split(" "),
  400: "четыреста четырёхсот четырёмстам четыреста четырьмястами четырёхстах".split(
    " ",
  ),
  500: hundreds("пять"),
  600: hundreds("шесть"),
  700: hundreds("семь"),
  800: hundreds("восемь", "восьм"),
  900: hundreds("девять"),
};
"одиннадцать двенадцать тринадцать четырнадцать пятнадцать шестнадцать семнадцать восемнадцать девятнадцать двадцать"
  .split(" ")
  .forEach((w, i) => (WORDS[11 + i] = soft(w)));
WORDS[30] = soft("тридцать");

export interface Noun {
  gender: Gender;
  /** Singular and plural in the six cases. */
  sg: readonly string[];
  pl: readonly string[];
  /** After 2, 3, 4 when it is not the genitive singular: "два квадратных метра". */
  few?: string;
}
/** метр, метра … метров. */
const m = (s: string, many = `${s}ов`): Noun => ({
  gender: "m",
  sg: [s, `${s}а`, `${s}у`, s, `${s}ом`, `${s}е`],
  pl: [`${s}ы`, many, `${s}ам`, `${s}ы`, `${s}ами`, `${s}ах`],
});
/** минута, минуты … минут. */
const f = (s: string, many = s): Noun => {
  const y = /[кгхч]$/.test(s) ? "и" : "ы";
  const o = /ч$/.test(s) ? "ей" : "ой";
  return {
    gender: "f",
    sg: [`${s}а`, `${s}${y}`, `${s}е`, `${s}у`, `${s}${o}`, `${s}е`],
    pl: [`${s}${y}`, many, `${s}ам`, `${s}${y}`, `${s}ами`, `${s}ах`],
  };
};
const same = (s: string, gender: Gender): Noun => ({
  gender,
  sg: Array<string>(6).fill(s),
  pl: Array<string>(6).fill(s),
});
/** квадратный километр. */
const with_ = (stem: string, noun: Noun): Noun => ({
  gender: "m",
  sg: ["ый", "ого", "ому", "ый", "ым", "ом"].map(
    (e, i) => `${stem}${e} ${noun.sg[i]}`,
  ),
  pl: ["ые", "ых", "ым", "ые", "ыми", "ых"].map(
    (e, i) => `${stem}${e} ${noun.pl[i]}`,
  ),
  few: `${stem}ых ${noun.sg[1]}`,
});
const plus = (noun: Noun, tail: string): Noun => ({
  ...noun,
  sg: noun.sg.map((x) => `${x} ${tail}`),
  pl: noun.pl.map((x) => `${x} ${tail}`),
});

export const THOUSAND = f("тысяч");
export const MILLION = m("миллион");
export const BILLION = m("миллиард");
export const TRILLION = m("триллион");
export const HOUR = m("час");
export const PERCENT = m("процент");
export const DEGREE = m("градус");
const METRE = m("метр");
const KILOMETRE = m("километр");

/** The noun in the form a whole number and a case ask for. */
export const counted = (n: number, noun: Noun, c: Case): string => {
  const k = few(n);
  if (k === 0) return noun.sg[AT[c]]!;
  if (c === "n" || c === "a")
    return k === 1 ? (noun.few ?? noun.sg[1]!) : noun.pl[1]!;
  return noun.pl[AT[c]]!;
};

const below1000 = (n: number, c: Case, g: Gender): string[] => {
  const out: string[] = [];
  const i = AT[c];
  const h = Math.floor(n / 100) * 100;
  let r = n % 100;
  if (h) out.push(WORDS[h]![i]!);
  if (r > 20 && r % 10) {
    out.push(WORDS[r - (r % 10)]![i]!);
    r %= 10;
  }
  if (r === 1) out.push(ONE[g][i]!);
  else if (r === 2 && g === "f" && (c === "n" || c === "a")) out.push("две");
  else if (r) out.push(WORDS[r]![i]!);
  return out;
};

const SCALES: [number, Noun][] = [
  [1e12, TRILLION],
  [1e9, BILLION],
  [1e6, MILLION],
  [1e3, THOUSAND],
];

/** A whole number in a case and gender: 21, "g", "f" is двадцати одной. */
export function cardinalIn(n: number, c: Case, g: Gender = "m"): string {
  if (n === 0) return ZERO[c];
  // Beyond the trillions (and what a number can hold exactly): digit by digit.
  if (!(n < 1e15))
    return Number.isFinite(n)
      ? [...BigInt(Math.round(n)).toString()]
          .map((d) => cardinalIn(Number(d), "n"))
          .join(" ")
      : "";
  const out: string[] = [];
  let rest = n;
  for (const [size, noun] of SCALES) {
    const k = Math.floor(rest / size);
    rest %= size;
    if (!k) continue;
    // "тысяча двести", not "одна тысяча двести".
    if (!(k === 1 && size === 1000 && !out.length))
      out.push(...below1000(k, c, noun.gender));
    out.push(counted(k, noun, c));
  }
  return [...out, ...below1000(rest, c, g)].join(" ");
}
const ZERO: Record<Case, string> = {
  n: "ноль",
  g: "нуля",
  d: "нулю",
  a: "ноль",
  i: "нулём",
  p: "нуле",
};

const PARTS = [
  "десят",
  "сот",
  "тысячн",
  "десятитысячн",
  "стотысячн",
  "миллионн",
];
/** одна целая, две целых, пятью десятыми. */
const part = (n: number, stem: string, c: Case) =>
  `${cardinalIn(n, c, "f")} ${stem}${
    few(n) === 0 && n
      ? ["ая", "ой", "ой", "ую", "ой", "ой"][AT[c]]
      : ["ых", "ых", "ым", "ых", "ыми", "ых"][AT[c]]
  }`;
/** 2,54 in a case, or null when there are too many digits to name the fraction. */
export function decimalIn(
  whole: number,
  digits: string,
  c: Case,
): string | null {
  const stem = PARTS[digits.length - 1];
  return stem
    ? `${part(whole, "цел", c)} и ${part(Number(digits), stem, c)}`
    : null;
}
/** 1,5: полтора метра, полторы минуты; около полутора метров. */
export const oneAndHalf = (noun: Noun, c: Case): string =>
  c === "n" || c === "a"
    ? `${noun.gender === "f" ? "полторы" : "полтора"} ${noun.sg[1]}`
    : `полутора ${noun.pl[AT[c]]}`;

/** An ordinal by the ending of its last word, given as for -ый: "ый", "ого", "ая", "ых" … */
export function ordinal(n: number, form: string): string {
  if (n === 0) return form === "ый" ? "нулевой" : `нулев${form}`;
  const w = toOrdinal(n).replace(/^одна (?=тысяча)/, "");
  if (w.endsWith("третий")) {
    const third: Record<string, string> = {
      ого: "ьего",
      ому: "ьему",
      ом: "ьем",
      ым: "ьим",
      ая: "ья",
      ое: "ье",
      ой: "ьей",
      ую: "ью",
      ые: "ьи",
      ых: "ьих",
      ыми: "ьими",
    };
    return w.slice(0, -2) + (third[form] ?? "ий");
  }
  return form === "ый" ? w : w.slice(0, -2) + form;
}

const ROUBLE: Noun = {
  gender: "m",
  sg: "рубль рубля рублю рубль рублём рубле".split(" "),
  pl: "рубли рублей рублям рубли рублями рублях".split(" "),
};
const KOPECK = f("копейк", "копеек");
const CENT = m("цент");
export const CURRENCIES: Record<string, { main: Noun; minor: Noun | null }> = {
  "₽": { main: ROUBLE, minor: KOPECK },
  "руб.": { main: ROUBLE, minor: KOPECK },
  руб: { main: ROUBLE, minor: KOPECK },
  $: { main: m("доллар"), minor: CENT },
  "€": { main: same("евро", "m"), minor: CENT },
  "£": { main: m("фунт"), minor: m("пенс") },
  "¥": { main: f("иен"), minor: null },
};

const SQUARE_KM = with_("квадратн", KILOMETRE);
const SQUARE_M = with_("квадратн", METRE);
const CUBIC_M = with_("кубическ", METRE);
const cubic: Noun = {
  ...CUBIC_M,
  sg: CUBIC_M.sg.map((x) => x.replace("кый", "кий").replace("кым", "ким")),
  pl: CUBIC_M.pl.map((x) => x.replace(/кы(?=[ехм])/, "ки")),
  few: "кубических метра",
};
export const UNITS: Record<string, Noun> = {
  км: KILOMETRE,
  м: METRE,
  см: m("сантиметр"),
  мм: m("миллиметр"),
  "км/ч": plus(KILOMETRE, "в час"),
  "м/с": plus(METRE, "в секунду"),
  "км/с": plus(KILOMETRE, "в секунду"),
  "мг/л": plus(m("миллиграмм"), "на литр"),
  "г/л": plus(m("грамм"), "на литр"),
  "м²": SQUARE_M,
  "кв. м": SQUARE_M,
  "кв.м": SQUARE_M,
  "км²": SQUARE_KM,
  "кв. км": SQUARE_KM,
  "кв.км": SQUARE_KM,
  "м³": cubic,
  "куб. м": cubic,
  "м³/с": plus(cubic, "в секунду"),
  "м³/сек": plus(cubic, "в секунду"),
  га: m("гектар"),
  ГГц: m("гигагерц", "гигагерц"),
  МГц: m("мегагерц", "мегагерц"),
  кГц: m("килогерц", "килогерц"),
  Гц: m("герц", "герц"),
  кВт: m("киловатт", "киловатт"),
  МВт: m("мегаватт", "мегаватт"),
  Вт: m("ватт", "ватт"),
  т: f("тонн"),
  кг: m("килограмм"),
  г: m("грамм"),
  мг: m("миллиграмм"),
  л: m("литр"),
  мл: m("миллилитр"),
  ч: HOUR,
  мин: f("минут"),
  сек: f("секунд"),
  МБ: m("мегабайт", "мегабайт"),
  ГБ: m("гигабайт", "гигабайт"),
  ТБ: m("терабайт", "терабайт"),
  коп: KOPECK,
  мес: {
    gender: "m",
    sg: "месяц месяца месяцу месяц месяцем месяце".split(" "),
    pl: "месяцы месяцев месяцам месяцы месяцами месяцах".split(" "),
  },
  нед: {
    gender: "f",
    sg: "неделя недели неделе неделю неделей неделе".split(" "),
    pl: "недели недель неделям недели неделями неделях".split(" "),
  },
  лс: {
    gender: "f",
    sg: [
      "лошадиная сила",
      "лошадиной силы",
      "лошадиной силе",
      "лошадиную силу",
      "лошадиной силой",
      "лошадиной силе",
    ],
    pl: [
      "лошадиные силы",
      "лошадиных сил",
      "лошадиным силам",
      "лошадиные силы",
      "лошадиными силами",
      "лошадиных силах",
    ],
    few: "лошадиные силы",
  },
  чел: {
    gender: "m",
    sg: "человек человека человеку человека человеком человеке".split(" "),
    pl: "люди человек людям человек людьми людях".split(" "),
  },
  шт: f("штук"),
  экз: m("экземпляр"),
};
export const SCALE_WORDS: Record<string, Noun> = {
  тыс: THOUSAND,
  млн: MILLION,
  млрд: BILLION,
  трлн: TRILLION,
};
