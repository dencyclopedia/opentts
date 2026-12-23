// German: numbers, prices, dates, times, ordinals, Roman numerals and abbreviations in words.
import { toCardinal, toOrdinal } from "n2words/de-DE";
import { ARTICLE, FEM_NOUN, MONTH, MONTHS, NEUT_NOUN, NOUN } from "./de-nouns";
import {
  type Context,
  type Gender,
  type Language,
  NO_CONTEXT,
  abbreviations,
  context,
  nextWord,
  numbers,
  previousWord,
  roman,
  sayDigits,
} from "./shared";

const SHORT_MONTHS: Record<string, string> = {
  "Jan.": "Januar",
  "Feb.": "Februar",
  "Aug.": "August",
  "Sep.": "September",
  "Sept.": "September",
  "Okt.": "Oktober",
  "Nov.": "November",
  "Dez.": "Dezember",
};
const FEMININE =
  /^\p{Lu}\p{L}*(?:ung|heit|keit|schaft|ion|tät|ur|ei|in|(?<!(?:End|Aug|Nam|Jung|Käs|Kund|Has|Löw|Aff|Interess|Gebäud|Gemüs|Getreid|Buchstab|Gedank|Will|Kolleg|Experte?|Neff|Bub))e)$/u;
const plain = (n: number) => toCardinal(n);
const cardinal = (n: number, c: Context, g?: Gender): string => {
  const noun = nextWord(c);
  if (n === 1)
    return g === "f" || (!g && FEMININE.test(noun))
      ? "eine"
      : g || /^\p{Lu}/u.test(noun)
        ? "ein"
        : "eins";
  return plain(n);
};
/** 1995 -> neunzehnhundertfünfundneunzig; from 2000 on, years are ordinary numbers. */
const year = (y: number): string =>
  y >= 1100 && y < 2000
    ? `${plain(Math.floor(y / 100))}hundert${y % 100 ? plain(y % 100) : ""}`
    : plain(y);

/** "3." in the form its article asks for: am dritten, der dritte, 3. Oktober -> dritter Oktober. */
function decline(n: number, before: string, noun: string): string {
  // "0." is followed by nothing in real text; the word list has no ordinal for it.
  const stem = n ? toOrdinal(n).replace(/e$/, "") : "nullt";
  const words = before.trimEnd().split(/\s+/);
  const article = (words.at(-1) ?? "").toLowerCase();
  const earlier = (words.at(-2) ?? "").toLowerCase();
  if (
    /^(?:am|im|vom|zum|zur|beim|den|dem|des|einem|einen|eines|einer|jedem|jeden|diesem|diesen|seinen|seinem|ihren|ihrem|meinen|meinem|unseren|unserem|die\s)$/.test(
      article,
    )
  )
    return `${stem}en`;
  if (article === "der")
    return /^(?:in|auf|aus|bei|mit|nach|seit|von|zu|an|ab|vor|während|trotz|wegen|innerhalb)$/.test(
      earlier,
    )
      ? `${stem}en`
      : `${stem}e`;
  if (/^(?:die|das|ins|ans|eine|jede|diese|dieses|dieser)$/.test(article))
    return `${stem}e`;
  if (
    /^(?:bis|ab|seit|vor|nach|mit|von|und|oder|zu)$/.test(article) &&
    new RegExp(`^${MONTH}`).test(noun)
  )
    return `${stem}en`;
  if (new RegExp(`^(?:${FEM_NOUN})$`).test(noun)) return `${stem}e`;
  if (new RegExp(`^(?:${NEUT_NOUN})$`).test(noun)) return `${stem}es`;
  return `${stem}er`;
}

const LANG: Language = {
  thousands: ".",
  cardinal,
  decimal: (whole, digits, mark) =>
    `${plain(whole)} ${mark === "." ? "Punkt" : "Komma"} ${sayDigits(digits, LANG)}`,
  digits: "null eins zwei drei vier fünf sechs sieben acht neun".split(" "),
  minus: "minus",
  plus: "plus",
  equals: "gleich",
  to: " bis ",
  ratio: " zu ",
  and: "und",
  date: (d, m, y, c) =>
    `${decline(d, c.before, MONTHS[m - 1]!)} ${MONTHS[m - 1]}${y ? ` ${year(y)}` : ""}`,
  timeSuffix: "Uhr|h",
  time: (h, min) =>
    `${h === 1 ? "ein" : plain(h)} Uhr${min ? ` ${plain(min)}` : ""}`,
  currencies: {
    "€": { forms: ["Euro", "Euro"], minor: { forms: ["Cent", "Cent"] } },
    EUR: { forms: ["Euro", "Euro"], minor: { forms: ["Cent", "Cent"] } },
    $: { forms: ["Dollar", "Dollar"], minor: { forms: ["Cent", "Cent"] } },
    USD: { forms: ["Dollar", "Dollar"], minor: { forms: ["Cent", "Cent"] } },
    CHF: {
      forms: ["Franken", "Franken"],
      minor: { forms: ["Rappen", "Rappen"] },
    },
    "£": { forms: ["Pfund", "Pfund"], minor: { forms: ["Penny", "Pence"] } },
    "¥": { forms: ["Yen", "Yen"], minor: null },
  },
  moneyAnd: " und ",
  scales: "Tausend|Millionen|Million|Milliarden|Milliarde|Billionen|Billion",
  scaleOf: () => " ",
  units: {
    km: { forms: ["Kilometer", "Kilometer"] },
    m: { forms: ["Meter", "Meter"] },
    cm: { forms: ["Zentimeter", "Zentimeter"] },
    mm: { forms: ["Millimeter", "Millimeter"] },
    "km/h": { forms: ["Kilometer pro Stunde", "Kilometer pro Stunde"] },
    "m²": { forms: ["Quadratmeter", "Quadratmeter"] },
    m2: { forms: ["Quadratmeter", "Quadratmeter"] },
    qm: { forms: ["Quadratmeter", "Quadratmeter"] },
    "km²": { forms: ["Quadratkilometer", "Quadratkilometer"] },
    km2: { forms: ["Quadratkilometer", "Quadratkilometer"] },
    GHz: { forms: ["Gigahertz", "Gigahertz"] },
    Ghz: { forms: ["Gigahertz", "Gigahertz"] },
    MHz: { forms: ["Megahertz", "Megahertz"] },
    kg: { forms: ["Kilogramm", "Kilogramm"] },
    g: { forms: ["Gramm", "Gramm"] },
    mg: { forms: ["Milligramm", "Milligramm"] },
    l: { forms: ["Liter", "Liter"] },
    L: { forms: ["Liter", "Liter"] },
    ml: { forms: ["Milliliter", "Milliliter"] },
    h: { forms: ["Stunde", "Stunden"], gender: "f" },
    "Std.": { forms: ["Stunde", "Stunden"], gender: "f" },
    min: { forms: ["Minute", "Minuten"], gender: "f" },
    "Min.": { forms: ["Minute", "Minuten"], gender: "f" },
    s: { forms: ["Sekunde", "Sekunden"], gender: "f" },
    MB: { forms: ["Megabyte", "Megabyte"] },
    GB: { forms: ["Gigabyte", "Gigabyte"] },
    TB: { forms: ["Terabyte", "Terabyte"] },
  },
  percent: () => "Prozent",
  degrees: { forms: ["Grad", "Grad"] },
  celsius: "Celsius",
  fahrenheit: "Fahrenheit",
  form: (f, n) => (n === 1 ? f[0]! : f[1]!),
};

const S = "[ \\u00a0\\u202f]?";
const dotted = (letters: string) =>
  new RegExp(`(?<![\\p{L}.])${letters.split("").join(`\\.${S}`)}\\.`, "gu");
const ABBR: [RegExp, string][] = [
  [dotted("zB"), "zum Beispiel"],
  [dotted("ZB"), "Zum Beispiel"],
  [dotted("dh"), "das heißt"],
  [dotted("ua"), "unter anderem"],
  [dotted("uU"), "unter Umständen"],
  [dotted("iR"), "im Regelfall"],
  [/(?<!\p{L})i\.\s?d\.\s?R\./gu, "in der Regel"],
  [/(?<!\p{L})v\.\s?Chr\./gu, "vor Christus"],
  [/(?<!\p{L})n\.\s?Chr\./gu, "nach Christus"],
  [/(?<!\p{L})usw\.(?=\s+[\p{Ll}]|,)/gu, "und so weiter"],
  [/(?<!\p{L})usw\./gu, "und so weiter."],
  [/(?<!\p{L})etc\.(?=\s+[\p{Ll}]|,)/gu, "et cetera"],
  [/(?<!\p{L})etc\./gu, "et cetera."],
  [/(?<!\p{L})bzw\./gu, "beziehungsweise"],
  [/(?<!\p{L})ca\./gu, "circa"],
  [/(?<!\p{L})ggf\./gu, "gegebenenfalls"],
  [/(?<!\p{L})evtl\./gu, "eventuell"],
  [/(?<!\p{L})inkl\./gu, "inklusive"],
  [/(?<!\p{L})vgl\./gu, "vergleiche"],
  [/(?<!\p{L})Nr\.\s?(?=\d)/gu, "Nummer "],
  [/(?<!\p{L})S\.\s?(?=\d)/gu, "Seite "],
  [/(?<!\p{L})Dr\.(?=\s)/gu, "Doktor"],
  [/(?<!\p{L})Prof\.(?=\s)/gu, "Professor"],
  [/(?<!\p{L})Hr\.(?=\s\p{Lu})/gu, "Herr"],
  [/(?<!\p{L})Fr\.(?=\s\p{Lu}\p{Ll})/gu, "Frau"],
  [/(?<!\p{L})St\.(?=\s\p{Lu})/gu, "Sankt"],
  [/(?<=\p{Ll})str\.(?=\s?\d|,|\s\p{Ll})/gu, "straße"],
  [/(?<!\p{L})Mio\./gu, "Millionen"],
  [/(?<!\p{L})Mrd\./gu, "Milliarden"],
  [/(?<!\p{L})Tel\.(?=\s?[\d+:(])/gu, "Telefon"],
  [/§\s?(?=\d)/gu, "Paragraf "],
];

const QUEENS =
  /^(?:Elisabeth|Katharina|Maria|Margarete|Margrethe|Viktoria|Christina|Anna|Isabella)$/;
const NAME_ENDS =
  /(?:Ludwig|Wilhelm|Friedrich|Heinrich|Otto|Karl|Franz|Josef|Joseph|Georg|Paul|Benedikt|Pius|Leo|Philipp|Leopold|Rudolf|Konrad|Johannes|Elisabeth|Katharina|Maria|Margarete|Napoleon|Ferdinand|Maximilian|Alexander|Nikolaus|Peter|August|Ernst|Albrecht|Eduard|Richard|Gustav|Franziskus|Isabella)s?$/;

function romans(text: string): string {
  return text
    .replace(
      new RegExp(
        `(?<![\\p{L}\\p{N}])([IVX]+)\\.(?=\\s(?:${NOUN}|Internationale)(?!\\p{L}))`,
        "gu",
      ),
      (s, r) => {
        const n = roman(r);
        return n ? `${n}.` : s;
      },
    )
    .replace(
      /(?<!\p{L})(\p{Lu}\p{Ll}+)\s([IVX]+)\.(\s*(?:$|[\p{Ll},;:!?)\]"”»–-]|\p{Lu})?)/gu,
      (s, name: string, r: string, tail: string, at: number, all: string) => {
        const n = roman(r);
        if (!n || !NAME_ENDS.test(name)) return s;
        const queen = QUEENS.test(name);
        const stem = toOrdinal(n)
          .replace(/e$/, "")
          .replace(/^./, (c) => c.toUpperCase());
        const p = previousWord(context(all, at, 0)).toLowerCase();
        const word =
          name.endsWith("s") &&
          !/^(?:Pius|Johannes|Nikolaus|Franziskus)$/.test(name)
            ? `${queen ? "der" : "des"} ${stem}en`
            : /^(?:von|mit|unter|bei|nach|zu|seit|kaiser[sn]|königs)$/.test(p)
              ? `${queen ? "der" : p.endsWith("s") ? "des" : "dem"} ${stem}en`
              : /^(?:für|gegen|durch|ohne|um)$/.test(p) && !queen
                ? `den ${stem}en`
                : `${queen ? "die" : "der"} ${stem}e`;
        // The dot belongs to the numeral; it also ends the sentence when nothing follows.
        const genitive =
          word.startsWith("des ") || (queen && name.endsWith("s"));
        const end = /^\s*(?:$|\p{Lu})/u.test(tail) && !genitive ? "." : "";
        return `${name} ${word}${end}${tail}`;
      },
    )
    .replace(
      /(?<!\p{L})((?:Kapitel|Band|Teil|Akt|Artikel|Phase|Typ|Stufe|Anhang)\s)([IVX]+)(?![\p{L}\p{N}])/gu,
      (s, w, r) => {
        const n = roman(r);
        return n ? `${w}${plain(n)}` : s;
      },
    );
}

function ordinals(text: string): string {
  const say = (s: string, n: string, at: number, all: string) => {
    const noun =
      new RegExp(`^\\s+(${MONTH}|\\p{L}+)`, "u").exec(
        all.slice(at + s.length),
      )?.[1] ?? "";
    return decline(Number(n), all.slice(0, at), noun);
  };
  return (
    text
      // Three in a row: "das 11., 12. und 13. Jahrhundert"
      .replace(
        new RegExp(
          `(?<![\\p{L}\\p{N}.,])(?:\\d{1,2}\\.,\\s)+\\d{1,2}\\.\\s(?:und|oder|bis)\\s\\d{1,2}\\.?(?=\\s(${MONTH}|${NOUN})(?!\\p{L}))`,
          "gu",
        ),
        (s, noun: string, at: number, all: string) =>
          s.replace(/(\d{1,2})\.?/g, (_d, n) =>
            decline(Number(n), all.slice(0, at), noun),
          ),
      )
      // Two in a row: "vom 3. bis 5. Oktober", "am 3. und 4. Mai"
      .replace(
        new RegExp(
          `(?<![\\p{L}\\p{N}.,])(\\d{1,3})\\.(?=\\s*(?:bis|und|oder|–|-)\\s*(?:zum\\s)?\\d{1,3}\\.\\s(?:${MONTH}|${NOUN})(?!\\p{L}))`,
          "gu",
        ),
        (s, n, at: number, all: string) =>
          decline(Number(n), all.slice(0, at), "") || s,
      )
      .replace(
        new RegExp(
          `(?<![\\p{L}\\p{N}.,])(\\d{1,3})\\.(?=\\s(?:${MONTH}|${NOUN})(?!\\p{L}))`,
          "gu",
        ),
        (s, n, at: number, all: string) => say(s, n, at, all),
      )
      .replace(
        new RegExp(
          `(?<=(?<!\\p{L})${ARTICLE}\\s)(\\d{1,3})\\.(?=\\s\\p{L})`,
          "giu",
        ),
        (s, n, at: number, all: string) => say(s, n, at, all),
      )
      .replace(
        /(?<![\p{L}\p{N}.,])(\d{1,3})\.(?=\s\p{Ll})/gu,
        (s, n, at: number, all: string) => say(s, n, at, all),
      )
      .replace(
        new RegExp(
          `(?<=\\p{L}\\s)(${Object.keys(SHORT_MONTHS)
            .map((m) => m.replace(".", "\\."))
            .join("|")})(?=\\s)`,
          "gu",
        ),
        (m) => SHORT_MONTHS[m]!,
      )
  );
}

export function normalizeDe(input: string): string {
  let t = ordinals(romans(abbreviations(input, ABBR))).replace(
    /(?<![\p{L}\p{N}.,–-])(\d{4})\s?[–-]\s?(\d{4})(?![\p{L}\p{N}–-]|[.,]\d)/gu,
    "$1 bis $2",
  );
  // 8.30 Uhr, 8 Uhr, 1 Uhr
  t = t
    .replace(
      /(?<![\p{L}\p{N}.,:])([01]?\d|2[0-4])\.([0-5]\d)(?=\sUhr)/gu,
      "$1:$2",
    )
    .replace(
      /(?<![\p{L}\p{N}.,:])([01]?\d|2[0-4])\sUhr(?:\s([0-5]?\d)(?![\p{N}.,:]))?(?!\p{L})/gu,
      (_s, h, m) => LANG.time(Number(h), Number(m ?? 0), NO_CONTEXT, ""),
    );
  // Years have their own reading before 2000: neunzehnhundertfünfundneunzig.
  t = t.replace(
    new RegExp(
      `(?<![\\p{L}\\p{N}.,$€£-]|[$€£]\\s)(1[1-9]\\d\\d)(?![\\p{L}\\p{N}]|[.,]\\d|\\s(?:€|EUR|${Object.keys(
        LANG.units,
      )
        .map((u) => u.replace(".", "\\."))
        .join("|")})(?!\\p{L}))`,
      "gu",
    ),
    (_s, y) => year(Number(y)),
  );
  t = t.replace(
    /(?<![\p{L}\p{N}.,])((?:1[1-9]|20)\d0)er(?!\p{L})/gu,
    (_s, y) => `${year(Number(y))}er`,
  );
  return numbers(t, LANG);
}
