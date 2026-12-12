// The SentencePiece tokenizer must give the same ids as the sentencepiece package (expected ids
// were produced with it from the same tokenizer.model). Skipped where the file is absent.
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SentencePieceUnigram } from "../../src/engines/pocket/tokenizer";

const FILE = ".models/pocket-tts/tokenizer.model";
const CASES: [string, number[]][] = [
  ["Hello, this is a short test.", [2994, 262, 285, 277, 267, 1165, 1115, 263]],
  [
    "It’s “quoted” — and naïve café 42%.",
    [
      333, 230, 132, 157, 261, 260, 230, 132, 160, 1431, 1025, 278, 230, 132,
      161, 260, 3133, 269, 913, 199, 179, 314, 331, 2250, 745, 260, 487, 365,
      885, 263,
    ],
  ],
  ["A  B\tC", [383, 260, 544, 13, 732]],
  [
    "Ｆｕｌｌｗｉｄｔｈ ½ ﬁ",
    [
      260, 243, 192, 170, 243, 193, 153, 243, 193, 144, 243, 193, 144, 243, 193,
      155, 243, 193, 141, 243, 193, 136, 243, 193, 152, 243, 193, 140, 260, 198,
      193, 260, 243, 176, 133,
    ],
  ],
  [
    "The quick brown fox jumps over the lazy dog, then sits down to read the morning news.",
    [
      364, 976, 3683, 521, 1923, 1609, 261, 408, 265, 697, 690, 327, 1497, 262,
      351, 1334, 261, 435, 266, 693, 265, 1220, 273, 1569, 263,
    ],
  ],
  [
    "日本語のテキスト 😀",
    [
      260, 234, 155, 169, 234, 160, 176, 236, 174, 162, 231, 133, 178, 231, 135,
      138, 231, 134, 177, 231, 134, 189, 231, 135, 140, 260, 244, 163, 156, 132,
    ],
  ],
  ["", []],
  [
    "   leading and trailing   ",
    [260, 260, 260, 893, 273, 269, 3007, 273, 260, 260, 260],
  ],
  [
    "Dr. Smith paid $1,234.56 on 3/4/2025 at 5:30 p.m.",
    [
      1555, 263, 3669, 2286, 1124, 341, 262, 365, 450, 487, 263, 437, 543, 288,
      260, 450, 51, 487, 51, 365, 316, 365, 437, 309, 260, 437, 3244, 450, 316,
      324, 263, 283, 263,
    ],
  ],
  ["Newline\nseparated", [1036, 994, 14, 563, 962, 2315]],
];

describe.skipIf(!existsSync(FILE))("Pocket TTS tokenizer", () => {
  const tok = existsSync(FILE)
    ? new SentencePieceUnigram(new Uint8Array(readFileSync(FILE)))
    : null;
  it("has the 4000-piece vocabulary", () => expect(tok!.size).toBe(4000));
  for (const [text, ids] of CASES)
    it(`encodes ${JSON.stringify(text).slice(0, 40)}`, () =>
      expect(tok!.encode(text)).toEqual(ids));
});

// One sentence per other language, with the ids sentencepiece gives from that language's own model.
const LANGUAGE_CASES: Record<string, [string, number[]]> = {
  de: [
    "Über den Wolken muss die Freiheit wohl grenzenlos sein, größer als 3 Straßen.",
    [
      260, 199, 160, 549, 292, 474, 739, 418, 263, 370, 265, 1110, 531, 1171,
      260, 2253, 263, 876, 358, 261, 260, 1323, 342, 260, 511, 2984, 263, 262,
    ],
  ],
  it: [
    "Perché la città è più bella di sera, già lo sapevi?",
    [
      260, 601, 272, 972, 271, 301, 1209, 262, 1420, 261, 475, 317, 2279, 390,
      316,
    ],
  ],
  pt: [
    "A coração não há razão, mas a ação é então nossa; não é?",
    [
      302, 322, 799, 270, 617, 2319, 261, 306, 264, 260, 372, 269, 403, 407, 63,
      270, 269, 281,
    ],
  ],
  es: [
    "El niño pequeño comió piñas y dijo: «¡qué rico!» mañana también.",
    [
      404, 1298, 304, 1621, 497, 1143, 987, 715, 265, 269, 660, 62, 260, 198,
      175, 198, 165, 714, 2788, 37, 198, 191, 260, 982, 284, 323, 264,
    ],
  ],
};
for (const [lang, [text, ids]] of Object.entries(LANGUAGE_CASES)) {
  const file = `.models/pocket-tts/${lang}/tokenizer.model`;
  describe.skipIf(!existsSync(file))(`Pocket TTS tokenizer (${lang})`, () =>
    it("matches sentencepiece", () =>
      expect(
        new SentencePieceUnigram(new Uint8Array(readFileSync(file))).encode(
          text,
        ),
      ).toEqual(ids)),
  );
}
