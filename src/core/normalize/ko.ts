// Korean: digits in Hangul. Counted things and hours take the native numbers (세 개, 세 시); minutes,
// dates, prices and measures take the Sino-Korean ones (삼십 분, 만 이천오백 원).
import { toCardinal } from "n2words/ko-KR";
import { asciiDigits, dates, phones, ratios } from "./shared";

const ONES = [
  "",
  "한",
  "두",
  "세",
  "네",
  "다섯",
  "여섯",
  "일곱",
  "여덟",
  "아홉",
];
const TENS = [
  "",
  "열",
  "스물",
  "서른",
  "마흔",
  "쉰",
  "예순",
  "일흔",
  "여든",
  "아흔",
];
const sino = (n: number) => toCardinal(n);
/** 1-99 before a counter: 한, 스무, 스물한. Larger numbers are Sino-Korean. */
const native = (n: number): string =>
  n < 1 || n > 99
    ? sino(n)
    : n === 20
      ? "스무"
      : TENS[Math.floor(n / 10)]! + ONES[n % 10]!;
const DIGIT = ["공", "일", "이", "삼", "사", "오", "육", "칠", "팔", "구"];
const one = (s: string) => [...s].map((d) => DIGIT[Number(d)]!).join("");
const POINT = ["영", ...DIGIT.slice(1)];

const NUM = "\\d+(?:,\\d{3})*(?:\\.\\d+)?";
const B = "(?<![A-Za-z\\p{N}_.,])";
function say(raw: string): string {
  const [whole, frac] = raw.replace(/,/g, "").split(".") as [string, string?];
  if (whole.length > 15 || /^0\d/.test(whole))
    return one(raw.replace(/\D/g, ""));
  return `${sino(Number(whole))}${frac ? ` 점 ${[...frac].map((d) => POINT[Number(d)]!).join("")}` : ""}`;
}
const month = (m: number) =>
  m === 6 ? "유월" : m === 10 ? "시월" : `${sino(m)}월`;

/** Counters that take native numbers. 개월, 개국 and 개년 do not, so 개 must stand alone. */
const COUNTERS =
  "시간|개(?!월|국|년|소)|명|사람|마리|권|잔|살|병|그릇|벌|켤레|송이|그루|채|척|가지|군데|곳|달(?!러)|번째|조각|쌍|봉지|상자|바퀴|자루|장(?!소|관|군)|대(?!학|로|회|통령)|배(?!송|달)|끼";
const UNITS: [string, string][] = [
  ["km/h", "킬로미터 퍼 아워"],
  ["km", "킬로미터"],
  ["km²", "제곱킬로미터"],
  ["km2", "제곱킬로미터"],
  ["m²", "제곱미터"],
  ["GHz", "기가헤르츠"],
  ["Ghz", "기가헤르츠"],
  ["cm", "센티미터"],
  ["mm", "밀리미터"],
  ["kg", "킬로그램"],
  ["mg", "밀리그램"],
  ["ml", "밀리리터"],
  ["GB", "기가바이트"],
  ["MB", "메가바이트"],
  ["m", "미터"],
  ["g", "그램"],
  ["L", "리터"],
  ["l", "리터"],
  ["%", "퍼센트"],
  ["℃", "도"],
  ["°C", "도"],
  ["°", "도"],
];
const LETTERS =
  "에이 비 씨 디 이 에프 지 에이치 아이 제이 케이 엘 엠 엔 오 피 큐 알 에스 티 유 브이 더블유 엑스 와이 제트".split(
    " ",
  );
/** AI, KTX, USB: said letter by letter. Longer ones with a vowel (NASA, ASUS) are words. */
const acronym = (s: string) =>
  [...s].map((c) => LETTERS[c.charCodeAt(0) - 65]!).join("");

export function normalizeKo(input: string): string {
  let t = asciiDigits(input);
  t = dates(t, {
    date: (d, m, y) => `${y ? `${sino(y)}년 ` : ""}${month(m)} ${sino(d)}일`,
  });
  t = phones(t, (g) => g.map(one).join(", "), "플러스 ");
  // The particle is written onto the number, so the shared pattern does not see 5678이에요.
  t = t.replace(
    /(?<![\p{N}-])(0\d{1,2}|\d{4})-(\d{3,4})(?:-(\d{4}))?(?![\p{N}-])/gu,
    (s, a: string, b: string, c: string | undefined) =>
      c || b.length === 4
        ? [a, b, c]
            .filter(Boolean)
            .map((x) => one(x!))
            .join(", ")
        : s,
  );
  t = t
    // 1~3마리, 10-11시: the counter is said twice, so both take native numbers.
    .replace(
      new RegExp(
        `${B}(\\d{1,2})\\s?[~～–-]\\s?(\\d{1,2})\\s?(${COUNTERS}|시(?!간|스템|즌|장|험|리즈|도|작))`,
        "gu",
      ),
      "$1$3에서 $2$3",
    )
    .replace(
      /(?<![\p{N}.,–~～-])(\d{1,4})\s?[~～–-]\s?(\d{1,4})(?![\p{N}–~～-]|[.,]\d)/gu,
      (s, a, b) => (Number(a) < Number(b) ? `${a}에서 ${b}` : s),
    )
    // 21 대 20, 3:2 are scores; 20대 is an age group, 3대 is three machines.
    .replace(
      new RegExp(`${B}(\\d{1,3})\\s?대\\s?(\\d{1,3})(?!\\d)`, "gu"),
      (_s, a, b) => `${sino(Number(a))} 대 ${sino(Number(b))}`,
    )
    .replace(
      new RegExp(`${B}([1-9]0)\\s?대(?!학|로|회|통령)`, "gu"),
      (_s, n) => `${sino(Number(n))}대`,
    )
    .replace(
      new RegExp(`${B}([01]?\\d|2[0-4]):([0-5]\\d)(?![\\d:])`, "gu"),
      (_s, h, m) =>
        `${Number(h) > 12 || Number(h) === 0 ? sino(Number(h)) : native(Number(h))} 시${Number(m) ? ` ${sino(Number(m))} 분` : ""}`,
    )
    .replace(
      new RegExp(`${B}(\\d{1,2})\\s?시(?!간|스템|즌|장|험|리즈|도|작)`, "gu"),
      (_s, h) =>
        `${Number(h) > 12 || Number(h) === 0 ? sino(Number(h)) : native(Number(h))} 시`,
    )
    .replace(new RegExp(`${B}(\\d{1,2})\\s?월`, "gu"), (s, m) =>
      Number(m) >= 1 && Number(m) <= 12 ? month(Number(m)) : s,
    )
    .replace(new RegExp(`${B}1\\s?번째`, "gu"), "첫 번째")
    .replace(
      new RegExp(`${B}(\\d{1,3})\\s?(${COUNTERS})`, "gu"),
      (_s, n, c) => `${native(Number(n))} ${c}`,
    )
    .replace(
      new RegExp(`${B}(${NUM})\\s?(만|억|조)?\\s?원`, "gu"),
      (_s, n, u) => `${say(n)}${u ? `${u} ` : " "}원`,
    )
    .replace(new RegExp(`[₩￦]\\s?(${NUM})`, "gu"), (_s, n) => `${say(n)} 원`)
    .replace(new RegExp(`\\$\\s?(${NUM})`, "gu"), (_s, n) => `${say(n)} 달러`)
    .replace(new RegExp(`${B}(${NUM})\\s?분`, "gu"), (_s, n) => `${say(n)} 분`);
  for (const [u, w] of UNITS)
    t = t.replace(
      new RegExp(
        `(?<![A-Za-z\\p{N}_.,])([-−])?(${NUM})\\s?${u.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&")}(?![A-Za-z])`,
        "gu",
      ),
      (_s, neg, n) => `${neg ? "영하 " : ""}${say(n)} ${w}`,
    );
  t = ratios(t, " 대 ").replace(
    new RegExp(`(?<![A-Za-z\\p{N}_.,])(${NUM})(?![A-Za-z\\p{N}_])`, "gu"),
    (_s, n) => say(n),
  );
  return t.replace(
    /(?<![A-Za-z\p{N}_.-])(?:[A-Z]{2,3}|[B-DF-HJ-NP-TV-Z]{4,5})(?![A-Za-z\p{N}_-])/gu,
    acronym,
  );
}
