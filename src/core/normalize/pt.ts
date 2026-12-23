// Portuguese (Brazil): numbers, prices, dates, times, ordinals, Roman numerals, abbreviations.
import { toCardinal, toOrdinal } from "n2words/pt-BR";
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
  "janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro".split(
    " ",
  );
const NOT_A_NOUN =
  /^(?:da|das|a|as|na|nas|e|ou|de|do|em|para|era|está|estava|mas|uma|cada|pela|pelas|quando|agora|ainda)$/iu;
const FEMININE =
  /(?:as?|ção|ções|são|sões|dades?|gem|gens|tudes?|vez|vezes|noites?|tardes?|mulher(?:es)?|partes?|mãos?|flor(?:es)?|luz|luzes|chaves?|classes?|leis?|irmãs?|maçãs?|manhãs?)$/iu;
const MASCULINE =
  /^(?:dias?|mapas?|\p{L}*(?:ema|ama|oma|ista)s?|planetas?|sofás?|chás?)$/iu;
const isFeminine = (w: string) =>
  !!w && !NOT_A_NOUN.test(w) && FEMININE.test(w) && !MASCULINE.test(w);
const feminine = (w: string): string => {
  // Only what stands behind the millions agrees: dois milhões e duzentas mil pessoas.
  const at = Math.max(w.lastIndexOf("milhões"), w.lastIndexOf("milhão"), 0);
  return (
    w.slice(0, at) +
    w
      .slice(at)
      .replace(/entos(?!\p{L})/gu, "entas")
      .replace(/(?<!\p{L})dois(?!\p{L})/gu, "duas")
      .replace(/(?<!\p{L})um(?!\p{L})/gu, "uma")
  );
};
const plain = (n: number) => toCardinal(n);
const cardinal = (n: number, c: Context, g?: Gender): string =>
  // After more than one the noun ends in -s ("o 403 viaja" has none).
  (g ??
    (isFeminine(nextWord(c)) && (n === 1 || /s$/iu.test(nextWord(c)))
      ? "f"
      : "m")) === "f"
    ? feminine(plain(n))
    : plain(n);
const hour = (h: number) =>
  `${feminine(plain(h))} ${h === 1 ? "hora" : "horas"}`;
const time = (h: number, min: number) =>
  `${hour(h)}${min ? ` e ${plain(min)} ${min === 1 ? "minuto" : "minutos"}` : ""}`;

const LANG: Language = {
  thousands: ".",
  cardinal,
  decimal: (whole, digits, mark) =>
    `${plain(whole)} ${mark === "." ? "ponto" : "vírgula"} ${fraction(digits, LANG, plain)}`,
  digits: "zero um dois três quatro cinco seis sete oito nove".split(" "),
  minus: "menos",
  plus: "mais",
  equals: "igual a",
  to: " a ",
  and: "e",
  date: (d, m, y) =>
    `${d === 1 ? "primeiro" : plain(d)} de ${MONTHS[m - 1]}${y ? ` de ${plain(y)}` : ""}`,
  timeSuffix: "h(?:oras)?",
  time,
  currencies: {
    R$: {
      forms: ["real", "reais"],
      minor: { forms: ["centavo", "centavos"] },
    },
    "€": {
      forms: ["euro", "euros"],
      minor: { forms: ["cêntimo", "cêntimos"] },
    },
    US$: {
      forms: ["dólar", "dólares"],
      minor: { forms: ["centavo", "centavos"] },
    },
    $: {
      forms: ["dólar", "dólares"],
      minor: { forms: ["centavo", "centavos"] },
    },
    "£": {
      forms: ["libra", "libras"],
      gender: "f",
      minor: { forms: ["centavo", "centavos"] },
    },
    "¥": { forms: ["iene", "ienes"], minor: null },
  },
  moneyAnd: " e ",
  scales: "mil|milhão|milhões|bilhão|bilhões|trilhão|trilhões",
  scaleOf: () => " de ",
  units: {
    km: { forms: ["quilômetro", "quilômetros"] },
    m: { forms: ["metro", "metros"] },
    cm: { forms: ["centímetro", "centímetros"] },
    mm: { forms: ["milímetro", "milímetros"] },
    "km/h": { forms: ["quilômetro por hora", "quilômetros por hora"] },
    "m²": { forms: ["metro quadrado", "metros quadrados"] },
    m2: { forms: ["metro quadrado", "metros quadrados"] },
    "km²": { forms: ["quilômetro quadrado", "quilômetros quadrados"] },
    "Km²": { forms: ["quilômetro quadrado", "quilômetros quadrados"] },
    km2: { forms: ["quilômetro quadrado", "quilômetros quadrados"] },
    GHz: { forms: ["gigahertz", "gigahertz"] },
    Ghz: { forms: ["gigahertz", "gigahertz"] },
    MHz: { forms: ["megahertz", "megahertz"] },
    kg: { forms: ["quilo", "quilos"] },
    g: { forms: ["grama", "gramas"] },
    mg: { forms: ["miligrama", "miligramas"] },
    l: { forms: ["litro", "litros"] },
    L: { forms: ["litro", "litros"] },
    ml: { forms: ["mililitro", "mililitros"] },
    min: { forms: ["minuto", "minutos"] },
    s: { forms: ["segundo", "segundos"] },
    MB: { forms: ["megabyte", "megabytes"] },
    GB: { forms: ["gigabyte", "gigabytes"] },
    TB: { forms: ["terabyte", "terabytes"] },
  },
  percent: () => "por cento",
  degrees: { forms: ["grau", "graus"] },
  celsius: "Celsius",
  fahrenheit: "Fahrenheit",
  form: (f, n) => (n === 1 ? f[0]! : f[1]!),
};

const ABBR: [RegExp, string][] = [
  [/(?<!\p{L})Sra\.(?=\s)/gu, "Senhora"],
  [/(?<!\p{L})Srta\.(?=\s)/gu, "Senhorita"],
  [/(?<!\p{L})Sr\.(?=\s)/gu, "Senhor"],
  [/(?<!\p{L})Dra\.(?=\s)/gu, "Doutora"],
  [/(?<!\p{L})Dr\.(?=\s)/gu, "Doutor"],
  [/(?<!\p{L})Profa?\.ª?(?=\s)/gu, "Professor"],
  [/(?<!\p{L})p\.\s?ex\./gu, "por exemplo"],
  [/(?<!\p{L})incl\./gu, "inclusive"],
  [/(?<!\p{L})etc\.(?=\s+\p{Ll}|,)/gu, "etcétera"],
  [/(?<!\p{L})etc\./gu, "etcétera."],
  [/(?<!\p{L})[nN]\.?[º°]\s?(?=\d)/gu, "número "],
  [/(?<!\p{L})(?:pág|p)\.\s?(?=\d)/gu, "página "],
  [/(?<=\d\s)a\.\s?C\.?(?!\p{L})/giu, "antes de Cristo"],
  [/(?<=\d\s)d\.\s?C\.?(?!\p{L})/giu, "depois de Cristo"],
  [/(?<!\p{L})Av\.(?=\s)/gu, "Avenida"],
  [/(?<!\p{L})aprox\./gu, "aproximadamente"],
  [/(?<!\p{L})tel\.(?=\s?[\d+:(])/giu, "telefone"],
];

const KINGS =
  /(?:Pedro|João|Paulo|Pio|Bento|Henrique|Luís|Luiz|Isabel|Elizabeth|Francisco|Jorge|Eduardo|Leão|Guilherme|Napoleão|Ricardo|Alexandre|Catarina|Maria|Afonso|Manuel|Sancho|Dinis|Carlos|Filipe|José|Fernando)$/u;
const WOMEN = /(?:Isabel|Elizabeth|Catarina|Maria)$/u;
const ordinal = (n: number, f: boolean) => {
  const w = toOrdinal(n);
  return f ? w.replace(/o(?!\p{L})/gu, "a") : w;
};

const CENTURIES =
  /(?<!\p{L})séculos?\s[IVX]+(?:(?:,|\s(?:e|ou|ao?)|\s?[–-])\s?[IVX]+)+(?!\p{L})/giu;
function romans(text: string): string {
  return romanList(text, CENTURIES, (n) =>
    n <= 10 ? ordinal(n, false) : plain(n),
  )
    .replace(
      /(?<!\p{L})((?:séculos?|capítulo|tomo|volume|parte|título|ato|fase|tipo|nível|artigo|anexo|livro|cena)\s)([IVX]+)(?![\p{L}\p{N}])/giu,
      (s, w, r) => {
        const n = roman(r);
        if (!n) return s;
        return `${w}${/^século/i.test(w) && n <= 10 ? ordinal(n, false) : plain(n)}`;
      },
    )
    .replace(
      /(?<!\p{L})(\p{Lu}[\p{Ll}]+)\s([IVX]+)(?![\p{L}\p{N}])/gu,
      (s, name, r) => {
        const n = roman(r);
        if (!n || (r.length < 2 && !KINGS.test(name))) return s;
        return `${name} ${n <= 10 ? ordinal(n, WOMEN.test(name)) : plain(n)}`;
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

export function normalizePt(input: string): string {
  let t = romans(abbreviations(input, ABBR))
    .replace(/(?<![\p{L}\p{N}.,])(\d{1,3}(?:\.000)?)\.?º(?!\p{L})/gu, (_s, n) =>
      ordinal(Number(n.replace(".", "")), false),
    )
    .replace(/(?<![\p{L}\p{N}.,])(\d{1,3})\.?ª(?!\p{L})/gu, (_s, n) =>
      ordinal(Number(n), true),
    )
    .replace(/(?<![\p{L}\p{N}.,])(\d{1,2})°(?=\s\p{Ll})/gu, (_s, n) =>
      ordinal(Number(n), false),
    );
  // 14h30, 18h
  t = t.replace(
    /(?<![\p{L}\p{N}.,:])([01]?\d|2[0-4])\s?h(?:\s?([0-5]\d)(?:\s?min)?)?(?![\p{L}\p{N}])(?:\s?[–-]\s?(?=\d{1,2}\s?h))?/gu,
    (s, h, m) =>
      `${time(Number(h), Number(m ?? 0))}${/[–-]\s?$/.test(s) ? " a " : ""}`,
  );
  t = t.replace(
    new RegExp(
      `(?<![\\p{L}\\p{N}.,/])1(?= de (?:${MONTHS.join("|")})(?!\\p{L}))`,
      "giu",
    ),
    "primeiro",
  );
  return numbers(t, LANG);
}
