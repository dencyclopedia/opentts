// Japanese: only what the voices misread in our tests. Small numbers with a counter (三人, 9時4分) are
// read correctly from digits and stay; prices, large numbers and the irregular days are written out.
import { toCardinal } from "n2words/ja-JP";
import { asciiDigits, dates, phones } from "./shared";

const kanji = (n: number) => toCardinal(n);
const MONTHS: Record<number, string> = {
  4: "しがつ",
  7: "しちがつ",
  9: "くがつ",
};
const DAYS: Record<number, string> = {
  1: "ついたち",
  2: "ふつか",
  3: "みっか",
  4: "よっか",
  5: "いつか",
  6: "むいか",
  7: "なのか",
  8: "ようか",
  9: "ここのか",
  10: "とおか",
  14: "じゅうよっか",
  20: "はつか",
  24: "にじゅうよっか",
};
const KANA_MONTH =
  "いち に さん し ご ろく しち はち く じゅう じゅういち じゅうに".split(" ");
const DIGIT = "ゼロ イチ ニー サン ヨン ゴー ロク ナナ ハチ キュー".split(" ");
const one = (s: string) => [...s].map((d) => DIGIT[Number(d)]!).join("");

/** 4月1日 -> しがつついたち, 5月15日 -> 5月15日 (read correctly as it is). */
const monthDay = (m: number, d: number): string =>
  DAYS[d]
    ? `${KANA_MONTH[m - 1]}がつ${DAYS[d]}`
    : `${MONTHS[m] ?? `${m}月`}${d}日`;

const NUM = "\\d+(?:,\\d{3})*(?:\\.\\d+)?";
const B = "(?<![A-Za-z\\p{N}_.,])";
function say(raw: string): string {
  const [whole, frac] = raw.replace(/,/g, "").split(".") as [string, string?];
  if (whole.length > 15 || /^0\d/.test(whole))
    return one(raw.replace(/\D/g, ""));
  return `${kanji(Number(whole))}${frac ? `点${[...frac].map((d) => (d === "0" ? "ゼロ" : kanji(Number(d)))).join("")}` : ""}`;
}
const LETTERS =
  "エー ビー シー ディー イー エフ ジー エイチ アイ ジェイ ケー エル エム エヌ オー ピー キュー アール エス ティー ユー ブイ ダブリュー エックス ワイ ゼット".split(
    " ",
  );
const acronym = (s: string) =>
  [...s].map((c) => LETTERS[c.charCodeAt(0) - 65]!).join("");
const UNITS: [string, string][] = [
  ["km/h", "キロメートル毎時"],
  ["km", "キロメートル"],
  ["cm", "センチメートル"],
  ["mm", "ミリメートル"],
  ["kg", "キログラム"],
  ["mg", "ミリグラム"],
  ["ml", "ミリリットル"],
  ["GHz", "ギガヘルツ"],
  ["Ghz", "ギガヘルツ"],
  ["km²", "平方キロメートル"],
  ["m²", "平方メートル"],
  ["GB", "ギガバイト"],
  ["MB", "メガバイト"],
  ["m", "メートル"],
  ["g", "グラム"],
  ["L", "リットル"],
  ["%", "パーセント"],
  ["℃", "度"],
  ["°C", "度"],
];

export function normalizeJa(input: string): string {
  let t = asciiDigits(input)
    .replace(/(?<=\d)，(?=\d{3})/g, ",")
    .replace(/(?<=\d)．(?=\d)/g, ".")
    .replace(/％/g, "%");
  t = dates(t, {
    date: (d, m, y) => `${y ? `${kanji(y)}年` : ""}${monthDay(m, d)}`,
  });
  t = phones(t, (g) => g.map(one).join("、"), "プラス ");
  t = t
    .replace(
      /(?<![\p{N}-])(0\d{1,3})-(\d{1,4})-(\d{3,4})(?![\p{N}-])/gu,
      (_s, ...g) =>
        g
          .slice(0, 3)
          .map((x) => one(String(x)))
          .join("、"),
    )
    .replace(/(?<![\p{N}])(\d{1,2})月(\d{1,2})日(?!間)/gu, (s, m, d) =>
      Number(m) >= 1 && Number(m) <= 12 && Number(d) >= 1 && Number(d) <= 31
        ? monthDay(Number(m), Number(d))
        : s,
    )
    .replace(/(?<![\p{N}])([479])月/gu, (_s, m) => MONTHS[Number(m)]!)
    .replace(
      new RegExp(`${B}([01]?\\d|2[0-4]):([0-5]\\d)(?![\\d:])`, "gu"),
      (_s, h, m) => `${Number(h)}時${Number(m) ? `${Number(m)}分` : ""}`,
    )
    .replace(
      new RegExp(`[¥￥]\\s?(${NUM})(万|億)?`, "gu"),
      (_s, n, u) => `${say(n)}${u ?? ""}円`,
    )
    .replace(
      new RegExp(`${B}(${NUM})(万|億)?円`, "gu"),
      (_s, n, u) => `${say(n)}${u ?? ""}円`,
    )
    .replace(
      new RegExp(`\\$\\s?(${NUM})(万|億)?`, "gu"),
      (_s, n, u) => `${say(n)}${u ?? ""}ドル`,
    );
  for (const [u, w] of UNITS)
    t = t.replace(
      new RegExp(
        `(?<![A-Za-z\\p{N}_.,])([-−])?(${NUM})\\s?${u}(?![A-Za-z])`,
        "gu",
      ),
      (_s, neg, n) => `${neg ? "マイナス" : ""}${say(n)}${w}`,
    );
  t = t.replace(/(?<![\d:.,])(\d{1,3}):(\d{1,3})(?![\d:]|[.,]\d)/g, "$1対$2");
  // Four digits and more, thousands marks and decimals; short numbers are left to the voice.
  t = t.replace(new RegExp(`${B}(${NUM})(?![A-Za-z\\p{N}_])`, "gu"), (s) =>
    /[.,]/.test(s) || s.length >= 4 ? say(s) : s,
  );
  return t.replace(
    /(?<![A-Za-z\p{N}_.-])(?:[A-Z]{2,3}|[B-DF-HJ-NP-TV-Z]{4,5})(?![A-Za-z\p{N}_-])/gu,
    acronym,
  );
}
