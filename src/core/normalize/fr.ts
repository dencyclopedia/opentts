// French: numbers, prices, dates, times, ordinals, Roman numerals and abbreviations in words.
import { toCardinal, toOrdinal } from "n2words/fr-FR";
import {
  type Context,
  type Gender,
  type Language,
  abbreviations,
  fraction,
  nextWord,
  numbers,
  roman,
} from "./shared";

const MONTHS =
  "janvier février mars avril mai juin juillet août septembre octobre novembre décembre".split(
    " ",
  );
const FEMININE =
  /^(?:\p{L}+(?:tion|sion|ette|ée|ance|ence|ture|esse|ille|euse|trice|ité)|fois|minutes?|heures?|secondes?|semaines?|personnes?|pages?|maisons?|voitures?|femmes?|pommes?|tonnes?|places?|choses?|tables?|chaises?|chambres?|rues?|portes?|villes?|images?|lettres?|bouteilles?|tasses?|cartes?|pièces?|lignes?|phrases?|réponses?|livres sterling|mères?|sœurs?|étoiles?|nuits?|main|mains|clés?|équipes?|salles?|boîtes?|roses?|vies?|nouvelles?|petites?|grandes?|bonnes?|seules?|autres? fois)$/iu;
const cardinal = (n: number, c: Context, g?: Gender): string => {
  const w = toCardinal(n);
  return (g ?? (FEMININE.test(nextWord(c)) ? "f" : "m")) === "f"
    ? w.replace(/(^|[\s-])un$/, "$1une")
    : w;
};
const plain = (n: number) => toCardinal(n);
const hour = (h: number) =>
  `${cardinal(h, { before: "", after: "" }, "f")} ${h < 2 ? "heure" : "heures"}`;

const LANG: Language = {
  thousands: "",
  cardinal,
  decimal: (whole, digits, mark) =>
    `${plain(whole)} ${mark === "." ? "point" : "virgule"} ${fraction(digits, LANG, plain)}`,
  digits: "zéro un deux trois quatre cinq six sept huit neuf".split(" "),
  minus: "moins",
  plus: "plus",
  equals: "égale",
  to: " à ",
  and: "et",
  date: (d, m, y) =>
    `${d === 1 ? "premier" : plain(d)} ${MONTHS[m - 1]}${y ? ` ${plain(y)}` : ""}`,
  timeSuffix: "h(?:eures)?",
  time: (h, min) =>
    `${hour(h)}${min ? ` ${cardinal(min, { before: "", after: "" }, "f")}` : ""}`,
  // French phone numbers are read in pairs: zéro un, quarante-deux, …
  phone: (groups) =>
    groups
      .flatMap((g) => (g.length === 10 ? g.match(/../g)! : [g]))
      .map((g) =>
        g.length > 3
          ? [...g].map((d) => LANG.digits[Number(d)]!).join(" ")
          : /^0/.test(g)
            ? [...g].map((d) => LANG.digits[Number(d)]!).join(" ")
            : plain(Number(g)),
      )
      .join(", "),
  currencies: {
    "€": {
      forms: ["euro", "euros"],
      minor: { forms: ["centime", "centimes"] },
    },
    EUR: {
      forms: ["euro", "euros"],
      minor: { forms: ["centime", "centimes"] },
    },
    $: { forms: ["dollar", "dollars"], minor: { forms: ["cent", "cents"] } },
    USD: { forms: ["dollar", "dollars"], minor: { forms: ["cent", "cents"] } },
    "£": {
      forms: ["livre", "livres"],
      gender: "f",
      minor: { forms: ["penny", "pence"] },
    },
    CHF: {
      forms: ["franc suisse", "francs suisses"],
      minor: { forms: ["centime", "centimes"] },
    },
    "¥": { forms: ["yen", "yens"], minor: null },
  },
  moneyAnd: " et ",
  scales: "mille|millions?|milliards?",
  scaleOf: (u) => (/^[aeiouy]/.test(u) ? " d'" : " de "),
  units: {
    km: { forms: ["kilomètre", "kilomètres"] },
    m: { forms: ["mètre", "mètres"] },
    cm: { forms: ["centimètre", "centimètres"] },
    mm: { forms: ["millimètre", "millimètres"] },
    "km/h": { forms: ["kilomètre heure", "kilomètres heure"] },
    "m²": { forms: ["mètre carré", "mètres carrés"] },
    m2: { forms: ["mètre carré", "mètres carrés"] },
    "km²": { forms: ["kilomètre carré", "kilomètres carrés"] },
    km2: { forms: ["kilomètre carré", "kilomètres carrés"] },
    GHz: { forms: ["gigahertz", "gigahertz"] },
    Ghz: { forms: ["gigahertz", "gigahertz"] },
    MHz: { forms: ["mégahertz", "mégahertz"] },
    kg: { forms: ["kilo", "kilos"] },
    g: { forms: ["gramme", "grammes"] },
    mg: { forms: ["milligramme", "milligrammes"] },
    l: { forms: ["litre", "litres"] },
    L: { forms: ["litre", "litres"] },
    ml: { forms: ["millilitre", "millilitres"] },
    cl: { forms: ["centilitre", "centilitres"] },
    min: { forms: ["minute", "minutes"], gender: "f" },
    s: { forms: ["seconde", "secondes"], gender: "f" },
    Mo: { forms: ["mégaoctet", "mégaoctets"] },
    Go: { forms: ["gigaoctet", "gigaoctets"] },
    To: { forms: ["téraoctet", "téraoctets"] },
  },
  percent: () => "pour cent",
  degrees: { forms: ["degré", "degrés"] },
  celsius: "Celsius",
  fahrenheit: "Fahrenheit",
  form: (f, n) => (n === 0 || n === 1 ? f[0]! : f[1]!),
};

const ABBR: [RegExp, string][] = [
  [/(?<!\p{L})av\.(?=\s\p{Lu})/gu, "avenue"],
  [/(?<!\p{L})M\.(?=\s\p{Lu}\p{Ll})/gu, "Monsieur"],
  [/(?<!\p{L})MM\.(?=\s\p{Lu})/gu, "Messieurs"],
  [/(?<!\p{L})Mme\.?(?=\s)/gu, "Madame"],
  [/(?<!\p{L})Mlle\.?(?=\s)/gu, "Mademoiselle"],
  [/(?<!\p{L})Dr\.?(?=\s\p{Lu})/gu, "Docteur"],
  [/(?<!\p{L})p\.\s?ex\./gu, "par exemple"],
  [/(?<!\p{L})c\.?-à-d\./gu, "c'est-à-dire"],
  // livraison incl. -> incluse, port incl. -> inclus
  [/(?<=(?:e|[ist]on|té)\s)incl\.(?=\s+\p{Ll}|,|\))/gu, "incluse"],
  [/(?<=(?:e|[ist]on|té)\s)incl\./gu, "incluse."],
  [/(?<!\p{L})incl\.(?=\s+\p{Ll}|,|\))/gu, "inclus"],
  [/(?<!\p{L})incl\./gu, "inclus."],
  [/(?<!\p{L})etc\.(?=\s+\p{Ll}|,)/gu, "et cétéra"],
  [/(?<!\p{L})etc\./gu, "et cétéra."],
  [/(?<!\p{L})[nN][°º]\s?(?=\d)/gu, "numéro "],
  [/(?<!\p{L})av\.\sJ\.-C\./gu, "avant Jésus-Christ"],
  [/(?<!\p{L})apr\.\sJ\.-C\./gu, "après Jésus-Christ"],
  [/(?<!\p{L})p\.\s?(?=\d)/gu, "page "],
  [/(?<!\p{L})p(?=\d{2,3}(?!\d))/gu, "page "],
  [/(?<!\p{L})env\.(?=\s)/gu, "environ"],
  [/(?<!\p{L})tél\.(?=\s?[\d+:(])/giu, "téléphone"],
];

const KINGS =
  /(?:Louis|François|Henri|Charles|Philippe|Napoléon|Jean|Paul|Pie|Benoît|Léon|Élisabeth|Elisabeth|Catherine|Guillaume|Édouard|Georges|Richard|Nicolas|Alexandre|Frédéric|Léopold|Robert|Clément|Innocent|Grégoire|Urbain|Félix)$/u;

function ordinals(text: string): string {
  const say = (n: number, end: string): string => {
    if (n === 1) return /^(?:re|ère)/.test(end) ? "première" : "premier";
    if (n === 2 && /^nde?/.test(end))
      return end.startsWith("nde") ? "seconde" : "second";
    return toOrdinal(n);
  };
  const END = "(ers?|res?|ères?|nde?s?|èmes?|es?|ᵉʳ|ᵉ)";
  return text
    .replace(
      new RegExp(`(?<![\\p{L}\\p{N}])([IVX]+)${END}(?![\\p{L}\\p{N}])`, "gu"),
      (s, r, end) => {
        const n = roman(r);
        return n && !(n === 1 && !/^(?:er|re|ère|ᵉʳ)/.test(end))
          ? say(n, end)
          : s;
      },
    )
    .replace(
      new RegExp(
        `(?<![\\p{L}\\p{N}.,])(\\d{1,4})\\s?${END}(?![\\p{L}\\p{N}])`,
        "gu",
      ),
      (_s, n, end) => say(Number(n), end),
    );
}

function romans(text: string): string {
  return text
    .replace(
      /(?<!\p{L})((?:chapitre|tome|volume|partie|titre|acte|phase|type|niveau|article|annexe|livre|scène)\s)([IVX]+)(?![\p{L}\p{N}])/giu,
      (s, w, r) => {
        const n = roman(r);
        return n ? `${w}${plain(n)}` : s;
      },
    )
    .replace(
      /(?<!\p{L})(\p{Lu}[\p{Ll}]+)\s([IVX]+)(?![\p{L}\p{N}])/gu,
      (s, name, r) => {
        const n = roman(r);
        if (!n || (r.length < 2 && !KINGS.test(name))) return s;
        return `${name} ${n === 1 ? "premier" : plain(n)}`;
      },
    );
}

export function normalizeFr(input: string): string {
  let t = romans(ordinals(abbreviations(input, ABBR)));
  // 18h45, 18 h 45, 21h
  t = t.replace(
    /(?<![\p{L}\p{N}.,:])([01]?\d|2[0-4])[ \u00a0\u202f]?h(?:[ \u00a0\u202f]?([0-5]\d))?(?![\p{L}\p{N}])(?:\s?[–-]\s?(?=\d{1,2}[ \u00a0]?h))?/gu,
    (s, h, m) =>
      `${LANG.time(Number(h), Number(m ?? 0), { before: "", after: "" }, "")}${/[–-]\s?$/.test(s) ? " à " : ""}`,
  );
  t = t.replace(
    new RegExp(
      `(?<![\\p{L}\\p{N}.,/])1(?= (?:${MONTHS.join("|")})(?!\\p{L}))`,
      "giu",
    ),
    "premier",
  );
  return numbers(t, LANG);
}
