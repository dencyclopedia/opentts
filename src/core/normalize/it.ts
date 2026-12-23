// Italian: numbers, prices, dates, times, ordinals, Roman numerals and abbreviations in words.
import { toCardinal, toOrdinal } from "n2words/it-IT";
import {
  type Context,
  type Gender,
  type Language,
  abbreviations,
  fraction,
  nextWord,
  numbers,
  roman,
  romanList,
} from "./shared";

const MONTHS =
  "gennaio febbraio marzo aprile maggio giugno luglio agosto settembre ottobre novembre dicembre".split(
    " ",
  );
const NOT_A_NOUN =
  /^(?:di|da|a|e|o|in|su|per|con|tra|fra|che|la|le|il|lo|gli|una|è|era|ma|ha|alla|dalla|della|nella|sulla|ora che)$/iu;
const FEMININE =
  /(?:a|ione|tà|tù|trice|ice|notte|parte|mano|chiave|classe|carne|nave|legge|voce|luce|croce|estate)$/iu;
const MASCULINE = /^(?:\p{L}*(?:ema|amma|oma|ista)|poeta|pianeta)$/iu;
const plain = (n: number) => toCardinal(n);
const isFeminine = (w: string) =>
  !!w && !NOT_A_NOUN.test(w) && FEMININE.test(w) && !MASCULINE.test(w);
const cardinal = (n: number, c: Context, g?: Gender): string => {
  const w = nextWord(c);
  if (n !== 1 || !w || NOT_A_NOUN.test(w)) return plain(n);
  if (g === "f" || (!g && isFeminine(w))) return "una";
  return /^(?:s[^aeiou]|z|gn|ps|x|y)/i.test(w) ? "uno" : "un";
};
const time = (h: number, min: number): string =>
  `${h === 1 ? "una" : plain(h)}${min ? ` e ${min < 10 ? "zero " : ""}${plain(min)}` : ""}`;

const LANG: Language = {
  thousands: ".",
  cardinal,
  decimal: (whole, digits, mark) =>
    `${plain(whole)} ${mark === "." ? "punto" : "virgola"} ${fraction(digits, LANG, plain)}`,
  digits: "zero uno due tre quattro cinque sei sette otto nove".split(" "),
  minus: "meno",
  plus: "più",
  equals: "uguale a",
  to: " a ",
  and: "e",
  date: (d, m, y) =>
    `${d === 1 ? "primo" : plain(d)} ${MONTHS[m - 1]}${y ? ` ${plain(y)}` : ""}`,
  time,
  currencies: {
    "€": {
      forms: ["euro", "euro"],
      minor: { forms: ["centesimo", "centesimi"] },
    },
    EUR: {
      forms: ["euro", "euro"],
      minor: { forms: ["centesimo", "centesimi"] },
    },
    $: {
      forms: ["dollaro", "dollari"],
      minor: { forms: ["centesimo", "centesimi"] },
    },
    "£": {
      forms: ["sterlina", "sterline"],
      gender: "f",
      minor: { forms: ["penny", "pence"] },
    },
    CHF: {
      forms: ["franco svizzero", "franchi svizzeri"],
      minor: { forms: ["centesimo", "centesimi"] },
    },
    "¥": { forms: ["yen", "yen"], minor: null },
  },
  moneyAnd: " e ",
  scales: "mila|milione|milioni|miliardo|miliardi",
  scaleOf: () => " di ",
  units: {
    km: { forms: ["chilometro", "chilometri"] },
    m: { forms: ["metro", "metri"] },
    cm: { forms: ["centimetro", "centimetri"] },
    mm: { forms: ["millimetro", "millimetri"] },
    "km/h": { forms: ["chilometro all'ora", "chilometri all'ora"] },
    "m²": { forms: ["metro quadrato", "metri quadrati"] },
    m2: { forms: ["metro quadrato", "metri quadrati"] },
    mq: { forms: ["metro quadrato", "metri quadrati"] },
    "km²": { forms: ["chilometro quadrato", "chilometri quadrati"] },
    km2: { forms: ["chilometro quadrato", "chilometri quadrati"] },
    GHz: { forms: ["gigahertz", "gigahertz"] },
    Ghz: { forms: ["gigahertz", "gigahertz"] },
    MHz: { forms: ["megahertz", "megahertz"] },
    kg: { forms: ["chilo", "chili"] },
    g: { forms: ["grammo", "grammi"] },
    mg: { forms: ["milligrammo", "milligrammi"] },
    l: { forms: ["litro", "litri"] },
    L: { forms: ["litro", "litri"] },
    ml: { forms: ["millilitro", "millilitri"] },
    h: { forms: ["ora", "ore"], gender: "f" },
    min: { forms: ["minuto", "minuti"] },
    s: { forms: ["secondo", "secondi"] },
    MB: { forms: ["megabyte", "megabyte"] },
    GB: { forms: ["gigabyte", "gigabyte"] },
    TB: { forms: ["terabyte", "terabyte"] },
  },
  percent: () => "per cento",
  degrees: { forms: ["grado", "gradi"] },
  celsius: "Celsius",
  fahrenheit: "Fahrenheit",
  form: (f, n) => (n === 1 ? f[0]! : f[1]!),
};

const ABBR: [RegExp, string][] = [
  [/(?<!\p{L})Sig\.ra(?=\s)/gu, "Signora"],
  [/(?<!\p{L})Sig\.na(?=\s)/gu, "Signorina"],
  [/(?<!\p{L})Sig\.(?=\s)/gu, "Signor"],
  [/(?<!\p{L})Dott\.ssa(?=\s)/gu, "Dottoressa"],
  [/(?<!\p{L})(?:Dott|Dr)\.(?=\s)/gu, "Dottor"],
  [/(?<!\p{L})Prof\.ssa(?=\s)/gu, "Professoressa"],
  [/(?<!\p{L})Prof\.(?=\s)/gu, "Professor"],
  [/(?<!\p{L})Avv\.(?=\s)/gu, "Avvocato"],
  [/(?<!\p{L})Ing\.(?=\s)/gu, "Ingegner"],
  [/(?<!\p{L})(?:p\.\s?es|ad\s?es)\./gu, "per esempio"],
  [/(?<!\p{L})ecc\.(?=\s+\p{Ll}|,)/gu, "eccetera"],
  [/(?<!\p{L})ecc\./gu, "eccetera."],
  [/(?<!\p{L})[nN]\.\s?º?\s?(?=\d)/gu, "numero "],
  [/(?<!\p{L})(?:pag|p)\.\s?(?=\d)/gu, "pagina "],
  [/(?<!\p{L})p(?=\d{2,3}(?!\d))/gu, "pagina "],
  [/(?<=anni )['’](?=\d\d(?!\d))/gu, ""],
  [/(?<!\p{L})tel\.(?=\s?[\d+:(])/giu, "telefono"],
  [/(?<!\p{L})a\.\s?C\.(?!\p{L})/gu, "avanti Cristo"],
  [/(?<!\p{L})d\.\s?C\.(?!\p{L})/gu, "dopo Cristo"],
];

const KINGS =
  /(?:Giovanni|Paolo|Pio|Benedetto|Enrico|Luigi|Isabella|Elisabetta|Francesco|Giorgio|Edoardo|Leone|Guglielmo|Napoleone|Riccardo|Pietro|Alessandro|Caterina|Maria|Vittorio|Emanuele|Umberto|Carlo|Filippo|Ferdinando|Federico|Amedeo|Clemente|Gregorio|Urbano|Innocenzo|Sisto|Giulio|Enzo)$/u;
const WOMEN = /(?:Isabella|Elisabetta|Caterina|Maria)$/u;
const ordinal = (n: number, f: boolean) =>
  f ? toOrdinal(n).replace(/o$/, "a") : toOrdinal(n);

const CENTURIES =
  /(?<!\p{L})[IVX]+(?:(?:,|\s(?:e|o|al))\s(?:il\s)?[IVX]+)+(?=\ssecolo(?!\p{L}))/gu;
function romans(text: string): string {
  return romanList(text, CENTURIES, (n) => ordinal(n, false))
    .replace(
      /(?<![\p{L}\p{N}])([IVX]+)(?=\s(?:secolo|millennio)(?!\p{L}))/giu,
      (s, r) => {
        const n = roman(r);
        return n ? ordinal(n, false) : s;
      },
    )
    .replace(
      /(?<!\p{L})((?:secolo|capitolo|tomo|volume|parte|titolo|atto|fase|tipo|livello|articolo|allegato|libro|scena)\s)([IVX]+)(?![\p{L}\p{N}])/giu,
      (s, w, r) => {
        const n = roman(r);
        return n
          ? `${w}${/^(?:secolo|capitolo|atto|libro|scena|parte)/i.test(w) ? ordinal(n, /^(?:scena|parte)/i.test(w)) : plain(n)}`
          : s;
      },
    )
    .replace(
      /(?<!\p{L})(\p{Lu}[\p{Ll}]+)\s([IVX]+)(?![\p{L}\p{N}])/gu,
      (s, name, r) => {
        const n = roman(r);
        if (!n || (r.length < 2 && !KINGS.test(name))) return s;
        return `${name} ${ordinal(n, WOMEN.test(name))}`;
      },
    )
    .replace(
      /(?<![\p{L}\p{N}])([IVX]{2,})(\s)(?=(\p{Lu}\p{Ll}+))/gu,
      (s, r, sp, next) => {
        const n = roman(r);
        return n ? `${ordinal(n, isFeminine(next))}${sp}` : s;
      },
    );
}

export function normalizeIt(input: string): string {
  let t = romans(abbreviations(input, ABBR))
    .replace(/(?<![\p{L}\p{N}.,])(\d{1,3})º(?!\p{L})/gu, (_s, n) =>
      ordinal(Number(n), false),
    )
    .replace(/(?<![\p{L}\p{N}.,])(\d{1,3})ª(?!\p{L})/gu, (_s, n) =>
      ordinal(Number(n), true),
    )
    .replace(/(?<![\p{L}\p{N}.,])(\d{1,2})°(?=\s\p{Ll})/gu, (_s, n) =>
      ordinal(Number(n), false),
    );
  t = t
    // "ore 14.45", "alle 14.45", "l'1:30"
    .replace(
      /(?<!\p{L})((?:ore|alle|dalle|le)\s)([01]?\d|2[0-4])\.([0-5]\d)(?![\p{N}.,])/giu,
      "$1$2:$3",
    )
    .replace(/(?<=\p{L}['’])1(?=:\d{2}|\s|[.,;]|$)(?::([0-5]\d))?/gu, (_s, m) =>
      time(1, Number(m ?? 0)),
    )
    .replace(
      new RegExp(
        `(?<![\\p{L}\\p{N}.,/])1(?= (?:${MONTHS.join("|")})(?!\\p{L}))`,
        "giu",
      ),
      "primo",
    )
    // l'11, dell'8: the article is glued to the number.
    .replace(
      /(?<=\p{L}['’])(\d{1,4})(?![\p{L}\p{N}]|[.,:]\d|\s?[%€$£°])/gu,
      (_s, n) => plain(Number(n)),
    );
  return numbers(t, LANG);
}
