// Spanish: numbers, prices, dates, times, ordinals, Roman numerals and abbreviations in words.
import { toCardinal, toOrdinal } from "n2words/es-ES";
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

export const MONTHS =
  "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split(
    " ",
  );
const NOT_A_NOUN =
  /^(?:de|del|y|e|o|u|a|al|en|es|son|era|por|con|que|para|más|menos|como|se|si|no|ni|la|el|los|las|lo|le|un|una|pero|sobre|entre|hasta|desde|según|sin|ha|han|fue|está|están|sale|va|mil|millón|millones)$/iu;
const FEMININE =
  /(?:as?|ión|iones|dad(?:es)?|tud(?:es)?|umbres?|veces|vez|noches?|tardes?|mujer(?:es)?|calles?|partes?|manos?|flor(?:es)?|luz|luces|clases?|llaves?|nubes?|leyes|imágenes|imagen|señales?)$/iu;
const MASCULINE =
  /^(?:días?|mapas?|\p{L}*(?:ema|ama|oma|ista)s?|planetas?|poetas?|sofás?|camión|camiones|avión|aviones|gorrión|gorriones|millón|millones)$/iu;

const gender = (c: Context, n: number): Gender | null => {
  const w = nextWord(c);
  if (/^(?:mil|millones)$/iu.test(w)) return "m";
  if (!w || NOT_A_NOUN.test(w)) return null;
  // "21 libros": after more than one the noun ends in -s ("Hacia 1976 ya" has none).
  if (n > 1 && !/s$/iu.test(w)) return null;
  return FEMININE.test(w) && !MASCULINE.test(w) ? "f" : "m";
};
const cardinal = (n: number, c: Context, g?: Gender): string => {
  const agree = g ?? gender(c, n);
  const w = toCardinal(n, {
    gender: agree === "f" ? "feminine" : "masculine",
  });
  // "un libro", "veintiún libros"; on its own the number stays "uno".
  return agree === "m" && nextWord(c)
    ? w.replace(/veintiuno$/, "veintiún").replace(/uno$/, "un")
    : w;
};
const plain = (n: number) => toCardinal(n);

const LANG: Language = {
  thousands: ".",
  commaThousands: true,
  cardinal,
  decimal: (whole, digits, mark) =>
    `${plain(whole)} ${mark === "." ? "punto" : "coma"} ${fraction(digits, LANG, plain)}`,
  digits: "cero uno dos tres cuatro cinco seis siete ocho nueve".split(" "),
  minus: "menos",
  plus: "más",
  equals: "igual a",
  to: " a ",
  and: "y",
  date: (d, m, y) =>
    `${d === 1 ? "primero" : plain(d)} de ${MONTHS[m - 1]}${y ? ` de ${plain(y)}` : ""}`,
  timeSuffix: "h(?:rs?|oras)?\\.?|[ap]\\.?\\s?m\\.?",
  time: (h, min, _c, suffix) => {
    const hours = toCardinal(h, { gender: "feminine" });
    const words =
      min === 0 ? hours : `${hours} ${min < 10 ? "cero " : ""}${plain(min)}`;
    const half = /^[ap]/.exec(suffix)?.[0];
    if (half)
      return `${words} de la ${half === "a" ? "mañana" : h === 12 || h < 8 ? "tarde" : "noche"}`;
    return suffix ? `${words} horas` : words;
  },
  currencies: {
    "€": {
      forms: ["euro", "euros"],
      minor: { forms: ["céntimo", "céntimos"] },
    },
    EUR: {
      forms: ["euro", "euros"],
      minor: { forms: ["céntimo", "céntimos"] },
    },
    $: {
      forms: ["dólar", "dólares"],
      minor: { forms: ["centavo", "centavos"] },
    },
    USD: {
      forms: ["dólar", "dólares"],
      minor: { forms: ["centavo", "centavos"] },
    },
    MXN: {
      forms: ["peso", "pesos"],
      minor: { forms: ["centavo", "centavos"] },
    },
    "£": {
      forms: ["libra", "libras"],
      gender: "f",
      minor: { forms: ["penique", "peniques"] },
    },
    "¥": { forms: ["yen", "yenes"], minor: null },
  },
  moneyAnd: " con ",
  scales: "mil|millón|millones|mil millones|billón|billones",
  scaleOf: () => " de ",
  units: {
    km: { forms: ["kilómetro", "kilómetros"] },
    m: { forms: ["metro", "metros"] },
    cm: { forms: ["centímetro", "centímetros"] },
    mm: { forms: ["milímetro", "milímetros"] },
    "km/h": { forms: ["kilómetro por hora", "kilómetros por hora"] },
    "m²": { forms: ["metro cuadrado", "metros cuadrados"] },
    m2: { forms: ["metro cuadrado", "metros cuadrados"] },
    "km²": { forms: ["kilómetro cuadrado", "kilómetros cuadrados"] },
    km2: { forms: ["kilómetro cuadrado", "kilómetros cuadrados"] },
    GHz: { forms: ["gigahercio", "gigahercios"] },
    Ghz: { forms: ["gigahercio", "gigahercios"] },
    MHz: { forms: ["megahercio", "megahercios"] },
    kg: { forms: ["kilo", "kilos"] },
    g: { forms: ["gramo", "gramos"] },
    mg: { forms: ["miligramo", "miligramos"] },
    l: { forms: ["litro", "litros"] },
    L: { forms: ["litro", "litros"] },
    ml: { forms: ["mililitro", "mililitros"] },
    h: { forms: ["hora", "horas"], gender: "f" },
    min: { forms: ["minuto", "minutos"] },
    s: { forms: ["segundo", "segundos"] },
    seg: { forms: ["segundo", "segundos"] },
    MB: { forms: ["megabyte", "megabytes"] },
    GB: { forms: ["gigabyte", "gigabytes"] },
    TB: { forms: ["terabyte", "terabytes"] },
  },
  percent: () => "por ciento",
  degrees: { forms: ["grado", "grados"] },
  celsius: "Celsius",
  fahrenheit: "Fahrenheit",
  form: (f, n) => (n === 1 ? f[0]! : f[1]!),
};

const ABBR: [RegExp, string][] = [
  [/(?<!\p{L})Sra\.(?=\s)/gu, "Señora"],
  [/(?<!\p{L})Srta\.(?=\s)/gu, "Señorita"],
  [/(?<!\p{L})Sr\.(?=\s)/gu, "Señor"],
  [/(?<!\p{L})Dra\.(?=\s)/gu, "Doctora"],
  [/(?<!\p{L})Dr\.(?=\s)/gu, "Doctor"],
  [/(?<!\p{L})Prof\.(?=\s)/gu, "Profesor"],
  [/(?<!\p{L})Uds\./gu, "ustedes"],
  [/(?<!\p{L})Ud\./gu, "usted"],
  [/(?<!\p{L})EE\.\s?UU\.?(?!\p{L})/gu, "Estados Unidos"],
  [/(?<!\p{L})p\.\s?ej\./gu, "por ejemplo"],
  [/(?<!\p{L})incl\./gu, "incluido"],
  [/(?<!\p{L})etc\.(?=\s+\p{Ll}|,)/gu, "etcétera"],
  [/(?<!\p{L})etc\./gu, "etcétera."],
  [/(?<!\p{L})(?:núm\.|n\.\s?º|nº|Nº|N\.º)\s?(?=\d)/gu, "número "],
  [/(?<!\p{L})(?:pág|p)\.\s?(?=\d)/gu, "página "],
  [/(?<=\d\s)a\.\s?C\.?(?!\p{L})/gu, "antes de Cristo"],
  [/(?<=\d\s)d\.\s?C\.?(?!\p{L})/gu, "después de Cristo"],
  [/(?<!\p{L})(?:Av|Avda)\.(?=\s)/gu, "Avenida"],
  [/(?<!\p{L})aprox\./gu, "aproximadamente"],
  [/(?<!\p{L})tel\.(?=\s?[\d+:(])/giu, "teléfono"],
];

const KINGS =
  /(?:Felipe|Carlos|Fernando|Alfonso|Juan|Pablo|Pío|Benedicto|Enrique|Luis|Luisa|Isabel|Francisco|Jorge|Eduardo|León|Guillermo|Napoleón|Ricardo|Pedro|Alejandro|Catalina|María|Jacobo|Sancho|Ramiro|Clemente|Inocencio|Gregorio|Urbano|Federico|Leopoldo)$/u;
const WOMEN = /(?:Isabel|Catalina|María|Luisa)$/u;
const ordinal = (n: number, g: "m" | "f") =>
  toOrdinal(n, { gender: g === "f" ? "feminine" : "masculine" });

const CENTURIES =
  /(?<!\p{L})siglos?\s[IVX]+(?:(?:,|\s(?:y|o|al?)|\s?[–-])\s?[IVX]+)+(?!\p{L})/giu;
function romans(text: string): string {
  return romanList(text, CENTURIES, plain)
    .replace(
      /(?<!\p{L})((?:siglos?|capítulo|tomo|volumen|parte|título|acto|fase|tipo|nivel|artículo|anexo|libro|escena)\s)([IVX]+)(?![\p{L}\p{N}])/giu,
      (s, w, r) => {
        const n = roman(r);
        return n ? `${w}${plain(n)}` : s;
      },
    )
    .replace(
      /(?<!\p{L})(\p{Lu}\p{Ll}+)\s([IVX]+)(?![\p{L}\p{N}])/gu,
      (s, name, r) => {
        const n = roman(r);
        if (!n || (r.length < 2 && !KINGS.test(name))) return s;
        return `${name} ${n <= 10 ? ordinal(n, WOMEN.test(name) ? "f" : "m") : plain(n)}`;
      },
    )
    .replace(
      /(?<![\p{L}\p{N}])([IVX]{2,})(\s)(?=(\p{Lu}\p{Ll}+))/gu,
      (s, r, sp, next) => {
        const n = roman(r);
        return n
          ? `${ordinal(n, gender({ before: "", after: ` ${next}` }, 1) === "f" ? "f" : "m")}${sp}`
          : s;
      },
    );
}

function ordinals(text: string): string {
  return text
    .replace(/(?<![\p{L}\p{N}.,])(\d{1,3})\.?\s?(er|ᵉʳ)(?!\p{L})/gu, (_s, n) =>
      ordinal(Number(n), "m").replace(/(primer|tercer)o$/, "$1"),
    )
    .replace(
      /(?<![\p{L}\p{N}.,])(\d{1,3})\.?(?:º|ro|do|to|vo|no|mo)(?!\p{L})/gu,
      (_s, n) => ordinal(Number(n), "m"),
    )
    .replace(
      /(?<![\p{L}\p{N}.,])(\d{1,3})\.?(?:ª|ra|da|ta|va|na|ma)(?!\p{L})/gu,
      (_s, n) => ordinal(Number(n), "f"),
    )
    .replace(/(?<![\p{L}\p{N}.,])(\d{1,2})°(?=\s\p{Ll})/gu, (_s, n) =>
      ordinal(Number(n), "m"),
    );
}

export function normalizeEs(input: string): string {
  let t = ordinals(romans(abbreviations(input, ABBR)));
  // "$1,250.50 pesos": the word says which currency the sign means.
  t = t.replace(
    /\$\s?([\d.,]*\d)\s(?:pesos|MXN|COP|ARS|CLP)(?!\p{L})/gu,
    "$1 MXN",
  );
  t = t.replace(
    new RegExp(
      `(?<![\\p{L}\\p{N}.,/])1(?= de (?:${MONTHS.join("|")})(?!\\p{L}))`,
      "giu",
    ),
    "primero",
  );
  return numbers(t, LANG);
}
