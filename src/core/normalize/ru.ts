// Russian: numbers, prices, dates, times, years, ordinals and abbreviations in words, in the case and
// gender the words around them ask for (a rule of thumb from endings, not a full grammar).
import { toCardinal, toOrdinal } from "n2words/ru-RU";
import {
  type Context,
  type Gender,
  type Language,
  abbreviations,
  nextWord,
  numbers,
  previousWord,
  roman,
} from "./shared";

const MONTHS =
  "января февраля марта апреля мая июня июля августа сентября октября ноября декабря".split(
    " ",
  );
const MONTH = `(?:${MONTHS.join("|")})`;

/** 1 рубль, 2 рубля, 5 рублей. */
const few = (n: number): 0 | 1 | 2 => {
  const t = n % 100;
  if (t >= 11 && t <= 14) return 2;
  return n % 10 === 1 ? 0 : n % 10 >= 2 && n % 10 <= 4 ? 1 : 2;
};

const GENITIVE: Record<string, string> = {
  ноль: "ноля",
  один: "одного",
  одна: "одной",
  одно: "одного",
  два: "двух",
  две: "двух",
  три: "трёх",
  четыре: "четырёх",
  восемь: "восьми",
  сорок: "сорока",
  девяносто: "девяноста",
  сто: "ста",
  пятьдесят: "пятидесяти",
  шестьдесят: "шестидесяти",
  семьдесят: "семидесяти",
  восемьдесят: "восьмидесяти",
  двести: "двухсот",
  триста: "трёхсот",
  четыреста: "четырёхсот",
  пятьсот: "пятисот",
  шестьсот: "шестисот",
  семьсот: "семисот",
  восемьсот: "восьмисот",
  девятьсот: "девятисот",
  тысяча: "тысячи",
  тысячи: "тысяч",
  час: "часа",
  часа: "часов",
  миллион: "миллиона",
  миллиона: "миллионов",
};
const genitive = (w: string): string =>
  w
    .split(" ")
    .map((x) => GENITIVE[x] ?? x.replace(/ь$/, "и"))
    .join(" ");

/** "к пяти книгам", "с пятью книгами": the ending of the noun says which of the two it is. */
const DATIVE: Record<string, string> = {
  два: "двум",
  две: "двум",
  три: "трём",
  четыре: "четырём",
  двести: "двумстам",
  триста: "трёмстам",
  четыреста: "четырёмстам",
  пятьсот: "пятистам",
  шестьсот: "шестистам",
  семьсот: "семистам",
  восемьсот: "восьмистам",
  девятьсот: "девятистам",
  тысяча: "тысяче",
  тысячи: "тысячам",
  тысяч: "тысячам",
};
const INSTRUMENTAL: Record<string, string> = {
  два: "двумя",
  две: "двумя",
  три: "тремя",
  четыре: "четырьмя",
  восемь: "восемью",
  пятьдесят: "пятьюдесятью",
  шестьдесят: "шестьюдесятью",
  семьдесят: "семьюдесятью",
  восемьдесят: "восемьюдесятью",
  двести: "двумястами",
  триста: "тремястами",
  четыреста: "четырьмястами",
  пятьсот: "пятьюстами",
  шестьсот: "шестьюстами",
  семьсот: "семьюстами",
  восемьсот: "восемьюстами",
  девятьсот: "девятьюстами",
  тысяча: "тысячей",
  тысячи: "тысячами",
  тысяч: "тысячами",
};
const inflect = (w: string, ending: string): string =>
  w
    .split(" ")
    .map((x) =>
      ending === "ам"
        ? (DATIVE[x] ?? genitive(x))
        : (INSTRUMENTAL[x] ??
          (/ь$/.test(x) ? x.replace(/ь$/, "ью") : genitive(x))),
    )
    .join(" ");

/** Prepositions that always take the genitive; "с" and "у" are left to the ending of the noun. */
const TAKES_GENITIVE =
  /^(?:около|до|после|от|из|без|для|против|среди|более|менее|больше|меньше|свыше|старше|младше|не менее|не более|порядка|кроме)$/iu;
const ACCUSATIVE_VERB =
  /^(?:за|через|на|стоит|стоил[аои]?|стоят|заплатил[аи]?|купил[аи]?|потратил[аи]?|получил[аи]?|съел[аи]?|взял[аи]?)$/iu;

const plain = (n: number, f = false): string =>
  toCardinal(n, { gender: f ? "feminine" : "masculine" }).replace(
    /^одна (?=тысяча)/,
    "",
  );
const guess = (n: number, w: string): Gender => {
  if (!w) return "m";
  if (few(n) === 0)
    return /(?:а|я|ая|яя|ость|чь|дверь|ночь)$/u.test(w) &&
      !/^(?:мужчина|дядя|папа|дедушка|на|за|для|два)$/u.test(w)
      ? "f"
      : /(?:о|е|ое|ее|мя)$/u.test(w) &&
          !/^(?:не|же|ко|по|до|во|но|кофе|его)$/u.test(w)
        ? "n"
        : "m";
  return few(n) === 1 &&
    /(?:ы|и|ые|ие)$/u.test(w) &&
    !/^(?:и|мы|вы|или|дни|ли)$/u.test(w)
    ? "f"
    : "m";
};
const cardinal = (n: number, c: Context, g?: Gender): string => {
  const noun = nextWord(c);
  const gender = g ?? guess(n, noun);
  let w = plain(n, gender === "f");
  if (gender === "n") w = w.replace(/один$/, "одно");
  const prev = previousWord(c);
  // Not after a number that ends in one: "к 21 книге" has a singular noun.
  if (few(n) !== 0 && n < 1_000_000 && !TAKES_GENITIVE.test(prev)) {
    const plural = /\p{L}{2,}(?:[ая](м)|[аяиы](ми))$/u.exec(noun);
    if (plural && !/^(?:сам|прям)/u.test(noun))
      return inflect(w, plural[1] ? "ам" : "ами");
  }
  if (
    TAKES_GENITIVE.test(prev) ||
    (/^(?:в|во|о|об|на|при)$/iu.test(prev) && /(?:ах|ях)$/u.test(noun)) ||
    (/^(?:с|со|у)$/iu.test(prev) && /(?:ов|ей|ек)$/u.test(noun))
  )
    return genitive(w);
  if (ACCUSATIVE_VERB.test(prev))
    return w.replace(/^тысяча/, "тысячу").replace(/одна(?= тысяча)?$/, "одну");
  return w;
};

/** 53-летний, 20-ти, 4-х: numbers glued to an ending or another word. */
const glued = (text: string): string =>
  text
    .replace(
      /(?<![\p{L}\p{N}.,])(\d{1,3})-(?=(?:лет|процентн|метров|километров|этажн|дневн|часов|минутн|месячн|кратн|местн|комнатн|значн)\p{L}+)/gu,
      (_s, n) => {
        const v = Number(n);
        const one = v % 10 === 1 && v % 100 !== 11;
        const w = genitive(plain(v))
          .replace(/ста(?= |$)/, v >= 100 && v < 200 ? "сто" : "ста")
          .replace("девяноста", "девяносто");
        return (one ? w.replace(/одного$/, "одно") : w).replace(/ /g, "");
      },
    )
    .replace(
      /(?<![\p{L}\p{N}.,])(?:(\d{1,3})-ти|([234])-х|(\d)-ми)(?!\p{L})/gu,
      (_s, a, b, c) => genitive(plain(Number(a ?? b ?? c))),
    );

/** "пятый" in another gender, number or case. `masc` ends in -ый, -ой or -ий (третий). */
function decline(masc: string, form: string): string {
  if (masc.endsWith("третий")) {
    const soft: Record<string, string> = {
      ый: "ий",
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
    return masc.slice(0, -2) + (soft[form] ?? "ий");
  }
  return form === "ый" ? masc : masc.slice(0, -2) + form;
}
const ordinal = (n: number, form: string): string =>
  decline(toOrdinal(n).replace(/^одна (?=тысяча)/, ""), form);

function years(text: string): string {
  const OF: Record<string, string> = {
    год: "ый",
    года: "ого",
    году: "ом",
    годе: "ом",
    годом: "ым",
    годы: "ые",
    годов: "ых",
    годах: "ых",
    годам: "ым",
  };
  return (
    text
      .replace(
        /(?<![\p{L}\p{N}.,])(\d{2,4})(?:-[а-яё]{1,3})?\s?(год(?:а|у|е|ом|ы|ов|ах|ам)?|гг?\.)(?!\p{L})/gu,
        (s, y: string, w: string, at: number, all: string) => {
          const n = Number(y);
          if (y.length < 4 && !/^год(?:ы|ов|ах|ам)$/.test(w)) return s;
          if (y.length === 4 && (n < 1000 || n > 2100)) return s;
          const before = all.slice(0, at);
          let word = w;
          if (w === "г.")
            word = new RegExp(`${MONTH}\\s$`, "u").test(before)
              ? "года"
              : /(?<!\p{L})(?:в|во)\s$/iu.test(before)
                ? "году"
                : /(?<!\p{L})(?:с|до|от|после|около|из)\s$/iu.test(before)
                  ? "года"
                  : "год";
          if (w === "гг.") word = "годы";
          // "г." may also have been the end of the sentence.
          const end =
            /\.$/.test(w) && /^\s*(?:$|\p{Lu})/u.test(all.slice(at + s.length))
              ? "."
              : "";
          // Сколько лет: "за 2 года" never gets here (four digits only).
          if (/^(?:году|года)$/.test(word) && /(?<!\p{L})к\s$/iu.test(before))
            return `${ordinal(n, "ому")} ${word}${end}`;
          return `${ordinal(n, OF[word] ?? "ый")} ${word}${end}`;
        },
      )
      // "с 1995 по 2000", "в 1990-х"
      .replace(/(?<![\p{L}\p{N}.,])(\d{2,4})-(е|х)(?!\p{L})/gu, (_s, n, e) =>
        ordinal(Number(n), e === "е" ? "ые" : "ых"),
      )
  );
}

const day = (n: number, before: string): string =>
  ordinal(
    n,
    /(?:сегодня|завтра|вчера|послезавтра|было|будет|на|—|–)\s*$/iu.test(before)
      ? "ое"
      : /(?<!\p{L})к\s$/iu.test(before)
        ? "ому"
        : "ого",
  );
const AFTER_GENITIVE = /^(?:с|со|до|от|после|около)$/iu;
const time = (h: number, min: number, c: Context): string => {
  const w = clock(h, min);
  return AFTER_GENITIVE.test(previousWord(c)) && h !== 1 ? genitive(w) : w;
};
const clock = (h: number, min: number): string =>
  min === 0
    ? h === 1
      ? "час"
      : `${plain(h)} ${["час", "часа", "часов"][few(h)]}`
    : `${plain(h)} ${min < 10 ? "ноль " : ""}${plain(min)}`;

const PLACES: Record<number, [string, string]> = {
  1: ["десятая", "десятых"],
  2: ["сотая", "сотых"],
  3: ["тысячная", "тысячных"],
};

const LANG: Language = {
  thousands: "",
  cardinal,
  decimal: (whole, digits, mark) => {
    const place = PLACES[digits.length];
    if (!place || mark === ".")
      return `${plain(whole)} ${mark === "." ? "точка" : "запятая"} ${digits.startsWith("0") || !place ? [...digits].map((d) => LANG.digits[Number(d)]!).join(" ") : plain(Number(digits))}`;
    const d = Number(digits);
    return `${plain(whole, true)} ${few(whole) === 0 ? "целая" : "целых"} и ${plain(d, true)} ${place[few(d) === 0 ? 0 : 1]}`;
  },
  digits: "ноль один два три четыре пять шесть семь восемь девять".split(" "),
  minus: "минус",
  plus: "плюс",
  equals: "равно",
  to: "-",
  ratio: " ",
  and: "и",
  date: (d, m, y, c) =>
    `${day(d, c.before)} ${MONTHS[m - 1]}${y ? ` ${ordinal(y, "ого")}${/^\s*г(?:ода|\.)/u.test(c.after) ? "" : " года"}` : ""}`,
  time,
  currencies: {
    "₽": {
      forms: ["рубль", "рубля", "рублей"],
      minor: { forms: ["копейка", "копейки", "копеек"], gender: "f" },
    },
    "руб.": {
      forms: ["рубль", "рубля", "рублей"],
      minor: { forms: ["копейка", "копейки", "копеек"], gender: "f" },
    },
    руб: {
      forms: ["рубль", "рубля", "рублей"],
      minor: { forms: ["копейка", "копейки", "копеек"], gender: "f" },
    },
    $: {
      forms: ["доллар", "доллара", "долларов"],
      minor: { forms: ["цент", "цента", "центов"] },
    },
    "€": {
      forms: ["евро", "евро", "евро"],
      minor: { forms: ["цент", "цента", "центов"] },
    },
    "£": {
      forms: ["фунт", "фунта", "фунтов"],
      minor: { forms: ["пенс", "пенса", "пенсов"] },
    },
    "¥": { forms: ["иена", "иены", "иен"], gender: "f", minor: null },
  },
  moneyAnd: " ",
  scales: "тысяч[аи]?|миллион(?:а|ов)?|миллиард(?:а|ов)?|триллион(?:а|ов)?",
  scaleOf: () => " ",
  units: {
    км: { forms: ["километр", "километра", "километров"] },
    м: { forms: ["метр", "метра", "метров"] },
    см: { forms: ["сантиметр", "сантиметра", "сантиметров"] },
    мм: { forms: ["миллиметр", "миллиметра", "миллиметров"] },
    "км/ч": {
      forms: ["километр в час", "километра в час", "километров в час"],
    },
    "м²": {
      forms: ["квадратный метр", "квадратных метра", "квадратных метров"],
    },
    "км²": {
      forms: [
        "квадратный километр",
        "квадратных километра",
        "квадратных километров",
      ],
    },
    ГГц: { forms: ["гигагерц", "гигагерца", "гигагерц"] },
    МГц: { forms: ["мегагерц", "мегагерца", "мегагерц"] },
    кг: { forms: ["килограмм", "килограмма", "килограммов"] },
    г: { forms: ["грамм", "грамма", "граммов"] },
    мг: { forms: ["миллиграмм", "миллиграмма", "миллиграммов"] },
    л: { forms: ["литр", "литра", "литров"] },
    мл: { forms: ["миллилитр", "миллилитра", "миллилитров"] },
    ч: { forms: ["час", "часа", "часов"] },
    мин: { forms: ["минута", "минуты", "минут"], gender: "f" },
    сек: { forms: ["секунда", "секунды", "секунд"], gender: "f" },
    МБ: { forms: ["мегабайт", "мегабайта", "мегабайт"] },
    ГБ: { forms: ["гигабайт", "гигабайта", "гигабайт"] },
    ТБ: { forms: ["терабайт", "терабайта", "терабайт"] },
  },
  percent: (n) =>
    n === null ? "процента" : ["процент", "процента", "процентов"][few(n)]!,
  degrees: { forms: ["градус", "градуса", "градусов"] },
  celsius: "Цельсия",
  fahrenheit: "Фаренгейта",
  form: (f, n) => (n === null ? f[1]! : f[few(n)]!),
};

/** млн and млрд after a number, in the form the number asks for. */
const scaled = (text: string): string =>
  text.replace(
    /(\d+(?:[.,]\d+)?)\s?(тыс|млн|млрд)\.?(?!\p{L})/gu,
    (_s, n: string, w: string) => {
      const forms = {
        тыс: ["тысяча", "тысячи", "тысяч"],
        млн: ["миллион", "миллиона", "миллионов"],
        млрд: ["миллиард", "миллиарда", "миллиардов"],
      }[w]!;
      return `${n} ${/[.,]/.test(n) ? forms[1] : forms[few(Number(n))]}`;
    },
  );

const ABBR: [RegExp, string][] = [
  [/(?<!\p{L})т\.\s?е\./gu, "то есть"],
  [/(?<!\p{L})т\.\s?к\./gu, "так как"],
  [/(?<!\p{L})и\sт\.\s?д\.(?=\s+\p{Ll}|,)/gu, "и так далее"],
  [/(?<!\p{L})и\sт\.\s?д\./gu, "и так далее."],
  [/(?<!\p{L})и\sт\.\s?п\.(?=\s+\p{Ll}|,)/gu, "и тому подобное"],
  [/(?<!\p{L})и\sт\.\s?п\./gu, "и тому подобное."],
  [/(?<!\p{L})и\sдр\.(?=\s+\p{Ll}|,)/gu, "и другие"],
  [/(?<!\p{L})до\sн\.\s?э\./gu, "до нашей эры"],
  [/(?<=(?:^|\s)на\s)ул\.(?=\s)/giu, "улице"],
  [/(?<!\p{L})ул\.(?=\s)/gu, "улица"],
  [/(?<=(?:^|\s)на\s)пр\.(?=\s)/giu, "проспекте"],
  [/(?<!\p{L})д\.\s?(?=\d)/gu, "дом "],
  [/(?<!\p{L})кв\.\s?(?=\d)/gu, "квартира "],
  [/(?<!\p{L})(?:стр|с)\.\s?(?=\d)/gu, "страница "],
  [/(?<=\d)\sгг\.(?=\s(?:до\s)?н\.\s?э)/gu, " годы"],
  [/(?<=(?:^|\s)в\s\d{4}-х)\sгг\./giu, " годах"],
  [/(?<=\d-х)\sгг\./gu, " годов"],
  [/(?<=(?:год|годы)\s)н\.\s?э\./gu, "нашей эры"],
  [/(?<=(?:^|\s)в\s)г\.(?=\s\p{Lu})/giu, "городе"],
  [/(?<!\p{L})г\.(?=\s?\p{Lu}\p{Ll})(?<!\d\s?г\.)/gu, "город"],
  [/(?<!\p{L})им\.(?=\s)/gu, "имени"],
  [/(?<!\p{L})напр\./gu, "например"],
  [/(?<!\p{L})тел\.(?=\s?[\d+:(])/giu, "телефон"],
  [/№\s?(?=\d)/gu, "номер "],
];

function ordinals(text: string): string {
  const FORM: Record<string, string> = {
    й: "ый",
    ый: "ый",
    ой: "ый",
    ий: "ый",
    я: "ая",
    ая: "ая",
    го: "ого",
    ого: "ого",
    му: "ому",
    ому: "ому",
    м: "ом",
    ом: "ом",
    ым: "ым",
    ю: "ую",
    ую: "ую",
    ое: "ое",
    ми: "ыми",
  };
  return text.replace(
    /(?<![\p{L}\p{N}.,])(\d{1,4})-(ый|ой|ий|ая|ого|ому|ом|ым|ую|ое|ми|го|му|й|я|м|ю|е)(?!\p{L})/gu,
    (_s, n, e: string, at: number, all: string) => {
      const before = all.slice(0, at);
      const noun =
        /^\S+\s+([\p{L}]+)/u.exec(all.slice(at))?.[1]?.toLowerCase() ?? "";
      let form = FORM[e] ?? "ое";
      // "в 5-й квартире": after a preposition the short -й stands for -ой.
      if (
        e === "й" &&
        /(?<!\p{L})(?:в|во|на|о|об|при|из|с|со|от|до|к|для|у|около|после)\s$/iu.test(
          before,
        ) &&
        /(?:е|и|ой|ей)$/u.test(noun)
      )
        form = "ой";
      if (e === "м" && /(?:ом|ем)$/u.test(noun)) form = "ым";
      if (e === "е") form = /(?:ы|и|а)$/u.test(noun) ? "ые" : "ое";
      return ordinal(Number(n), form);
    },
  );
}

const ONES = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX"];
const TSARS: [RegExp, string][] = [
  [/^(?:Екатерина|Елизавета|Анна|Мария|Виктория)$/u, "ая"],
  [/^(?:Екатерин|Елизавет|Анн|Мари|Виктори)(?:ы|е|и)$/u, "ой"],
  [/^(?:Екатерин|Елизавет|Анн)у$/u, "ую"],
  [
    /^(?:П[её]тр|Иван|Александр|Николай|Павел|Людовик|Карл|Генрих|Фридрих|Вильгельм|Филипп|Людвиг|Наполеон|Бенедикт|Лев|Василий)$/u,
    "ый",
  ],
  [
    /^(?:Петр|Иван|Александр|Никола|Павл|Людовик|Карл|Генрих|Фридрих|Вильгельм|Филипп|Наполеон|Васили)(?:а|я)$/u,
    "ого",
  ],
  [
    /^(?:Петр|Иван|Александр|Никола|Павл|Людовик|Карл|Генрих|Фридрих|Вильгельм|Филипп|Наполеон|Васили)(?:у|ю)$/u,
    "ому",
  ],
  [
    /^(?:Петр|Иван|Александр|Никола|Павл|Людовик|Карл|Генрих|Фридрих|Вильгельм|Филипп|Наполеон|Васили)(?:ом|ем)$/u,
    "ым",
  ],
  [
    /^(?:Петр|Иван|Александр|Никола|Павл|Людовик|Карл|Генрих|Фридрих|Вильгельм|Филипп|Наполеон|Васили)(?:е|и)$/u,
    "ом",
  ],
];
function romans(text: string): string {
  return (
    text
      // "19 века" is a century; "3 века" may be three of them.
      .replace(
        /(?<![\p{L}\p{N}.,])([5-9]|1\d|2[01])(?=\sвек(?:а|е|у|ом)?(?!\p{L}))/gu,
        (_s, n) => "X".repeat(Math.floor(n / 10)) + ONES[n % 10]!,
      )
      .replace(
        /(?<![\p{L}\p{N}])[IVX]+(?:(?:,|\sи|\s?[–-])\s?[IVX]+)+(?=\s?(?:век(а|е|ах|ов)))/gu,
        (s, end: string) =>
          s.replace(/[IVX]+/g, (r) => {
            const n = roman(r);
            return n
              ? ordinal(n, end === "а" ? "ый" : end === "ов" ? "ого" : "ом")
              : r;
          }),
      )
      .replace(
        /(?<![\p{L}\p{N}])([IVX]+)\s(век(?:а|е|у|ом)?|в\.)(?!\p{L})/gu,
        (s, r, w: string, at: number, all: string) => {
          const n = roman(r);
          if (!n) return s;
          const word =
            w === "в."
              ? /(?<!\p{L})в\s$/iu.test(all.slice(0, at))
                ? "веке"
                : "века"
              : w;
          const form =
            { век: "ый", века: "ого", веке: "ом", веку: "ому", веком: "ым" }[
              word
            ] ?? "ый";
          return `${ordinal(n, form)} ${word}`;
        },
      )
      .replace(
        /(?<!\p{L})(\p{Lu}\p{Ll}+)\s([IVX]+)(?![\p{L}\p{N}])/gu,
        (s, name, r) => {
          const n = roman(r);
          const form = TSARS.find(([re]) => re.test(name))?.[1];
          return n && form
            ? `${name} ${ordinal(n, form).replace(/^./, (c) => c.toUpperCase())}`
            : s;
        },
      )
  );
}

export function normalizeRu(input: string): string {
  let t = input;
  // 400 г. до н. э.
  t = t.replace(
    /(?<![\p{L}\p{N}.,])(\d{1,4})\sг\.\s(до\s)?н\.\s?э(?:\.(?=\s*\p{Ll}|,))?/gu,
    (_s, y, bc: string | undefined, at: number, all: string) => {
      const p = previousWord({ before: all.slice(0, at), after: "" });
      const [form, word] = /^(?:с|до|от|после|около|из)$/iu.test(p)
        ? ["ого", "года"]
        : /^в$/iu.test(p)
          ? ["ом", "году"]
          : ["ый", "год"];
      return `${ordinal(Number(y), form!)} ${word} ${bc ?? ""}нашей эры`;
    },
  );
  t = romans(ordinals(years(glued(scaled(abbreviations(t, ABBR))))));
  // "(с 2009)": a year with nothing behind it.
  t = t.replace(
    /(?<=(?:^|[\s(«"])(с|до|от|после|около|в|к)\s)(1[1-9]\d\d|20\d\d)(?=\s?(?:[.,;:)!?»"](?!\d)|$))/gimu,
    (y, p: string) =>
      ordinal(Number(y), /в/i.test(p) ? "ом" : /к/i.test(p) ? "ому" : "ого"),
  );
  // 15 мая 1995, 15 мая (the year has been handled when "года" follows it)
  t = t.replace(
    new RegExp(
      `(?<![\\p{L}\\p{N}.,/])(\\d{1,2})\\s(${MONTH})(?!\\p{L})(?:\\s(\\d{4})(?![\\p{L}\\p{N}]|[.,]\\d))?`,
      "giu",
    ),
    (s, d, m, y, at: number, all: string) =>
      Number(d) < 1 || Number(d) > 31
        ? s
        : `${day(Number(d), all.slice(0, at))} ${m}${y ? ` ${ordinal(Number(y), "ого")} года` : ""}`,
  );
  // "с 1995 по 2000 год" is read as years on both sides.
  t = t.replace(/(?<=(?:^|\s)с\s)(1\d{3}|20\d{2})(?=\sпо\s)/giu, (y) =>
    ordinal(Number(y), "ого"),
  );
  return numbers(t, LANG);
}
