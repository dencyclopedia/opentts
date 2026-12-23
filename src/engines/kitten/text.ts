// KittenTTS 2 front end. Nano's English model was trained on misaki phonemes; the other Nano languages
// and Mini on eSpeak NG phonemes, with a 114-symbol vocabulary (the same IPA set Kokoro uses). Here every
// language goes through eSpeak NG (our own build, src/engines/espeak); English reuses the Kokoro clean-up and
// fix-ups, and for Nano is then rewritten in misaki's symbols (toMisaki). This is simpler than the
// vendor's English path (misaki lexicon, CMUdict and a small BART G2P for unknown words), so English
// phonemes can still differ for some words: see docs/spikes/kitten.md.
import {
  fixPhonemes,
  splitPunctuation,
  tidy,
  type Phonemizer,
  type Vocab,
} from "../kokoro/text";
import type { KittenLang, KittenVariant } from "./manifest";

const ESPEAK_VOICE: Record<KittenLang, string> = {
  en: "en-us",
  de: "de",
  es: "es",
  fr: "fr-fr",
  hi: "hi",
  it: "it",
  pt: "pt-br",
  ru: "ru",
  da: "da",
  fi: "fi",
  nl: "nl",
  sv: "sv",
  sw: "sw",
  tr: "tr",
  ko: "ko",
};

/** eSpeak marks the vocabulary has no row for, folded as in the vendor's phoneme list. */
const FOLD: [string, string][] = [
  ["̪", ""],
  ["̩", ""],
  ["̍", ""],
  ["̯", ""],
  ["ɭ", "l"],
  ["ɫ", "l"],
  ["ɵ", "ø"],
  ["ε", "ɛ"],
  ["¿", ""],
  ["¡", ""],
  [" ", " "],
  ["-", ""],
];

/** Extra clean-up the vendor applies for the Mini model's eSpeak languages. */
const FOLD_MINI_BEFORE: [string, string][] = [
  [" ", " "],
  ["\t", " "],
  ["«", ""],
  ["»", ""],
  ["‘", ""],
  ["’", ""],
  ["'", ""],
  ["~", ""],
  ["·", ""],
  ["#", ""],
  ["؟", "?"],
];
const FOLD_MINI_AFTER: [string, string][] = [["g", "ɡ"]];

/** Hindi: sentence-ending danda is a full stop for eSpeak; flaps come back as ɽ. */
function hindiBefore(t: string): string {
  return t.replaceAll("।", ".").replaceAll("॥", ".");
}
function hindiAfter(ph: string, source: string): string {
  let s = ph.replaceAll("r.h", "ɽʰ");
  s = s.replace(/(\p{L})r\.(?=\p{L})/gu, "$1ɽ");
  if (/\u095C|\u095D|[डढ]\u093C/u.test(source))
    s = s.replace(/r\.(?=\s|$|[.,!?;:])/g, "ɽ");
  return s;
}

/**
 * American English in misaki's notation: one symbol per diphthong and affricate, no length marks,
 * T for the flap. Nano's English model reads the eSpeak spelling of these sounds as separate vowels
 * ("fox" and "lazy" came out as other words), so this step is required, not cosmetic. Order matters.
 */
const MISAKI: [RegExp, string][] = [
  [/eɪ/g, "A"],
  [/aɪ/g, "I"],
  [/aʊ/g, "W"],
  [/oʊ/g, "O"],
  [/ɔɪ/g, "Y"],
  [/tʃ/g, "ʧ"],
  [/dʒ/g, "ʤ"],
  [/(\S)\u0329/g, "ᵊ$1"],
  [/ɚɹ?/g, "əɹ"],
  [/əl/g, "ᵊl"],
  [/ɐ/g, "ə"],
  [/ʔ/g, "t"],
  [/ɜːɹ?/g, "ɜɹ"],
  [/ɪə/g, "iə"],
  [/ː/g, ""],
  [/ɾ/g, "T"],
  [/o/g, "ɔ"],
];
export function toMisaki(phonemes: string): string {
  let s = phonemes;
  for (const [from, to] of MISAKI) s = s.replace(from, to);
  return s;
}

export async function phonemizeKitten(
  text: string,
  lang: KittenLang,
  phonemize: Phonemizer,
  variant: KittenVariant = "nano",
): Promise<string> {
  const mini = variant === "mini";
  if (mini) {
    for (const [a, b] of FOLD_MINI_BEFORE) text = text.replaceAll(a, b);
    if (lang === "hi") text = hindiBefore(text);
  }
  const source = text;
  const parts = splitPunctuation(tidy(text));
  const out = await Promise.all(
    parts.map(async (p) =>
      p.match
        ? p.text
        : (await phonemize(p.text, ESPEAK_VOICE[lang])).join(" "),
    ),
  );
  let s = out.join("");
  if (lang === "en") {
    const ph = fixPhonemes(s, false);
    return mini ? ph : toMisaki(ph);
  }
  for (const [a, b] of FOLD) s = s.replaceAll(a, b);
  if (mini) {
    for (const [a, b] of FOLD_MINI_AFTER) s = s.replaceAll(a, b);
    if (lang === "hi") s = hindiAfter(s, source);
  }
  return s.trim();
}

/** The end-of-text id the model was trained with. */
const END_TOKEN = 10;

/** [0] + phoneme ids + [10] + [0]; "(" and ")" are read as a comma. */
export function tokenizeKitten(phonemes: string, vocab: Vocab): number[] {
  const ids: number[] = [];
  for (const ch of phonemes) {
    const id = vocab[ch];
    if (id !== undefined) ids.push(id);
    else if (ch === "(" || ch === ")") ids.push(vocab[","]!);
  }
  return [0, ...ids, END_TOKEN, 0];
}

export interface Trim {
  lead: number;
  trail: number;
}

/** Silence to cut at both ends, from the per-token durations the model returns. */
export function trimFor(
  length: number,
  durations: ArrayLike<number | bigint>,
  keepStart: boolean,
): Trim {
  let total = 0;
  for (let i = 0; i < durations.length; i++) total += Number(durations[i]);
  const spf = Math.max(1, Math.round(length / Math.max(total, 1)));
  const first = Number(durations[0] ?? 0);
  const last = Number(durations[durations.length - 1] ?? 0);
  const lead = keepStart ? 0 : Math.max(0, first - 1) * spf;
  const trail = Math.max(0, last - 1) * spf;
  return lead + trail + spf < length ? { lead, trail } : { lead: 0, trail: 0 };
}

/** Apply the trim and 5 ms fades, clipped to [-1, 1]. */
export function shape(wav: Float32Array, { lead, trail }: Trim): Float32Array {
  const w = Float32Array.from(wav.subarray(lead, wav.length - trail), (x) =>
    Math.max(-1, Math.min(1, x)),
  );
  const f = Math.min(120, Math.floor(w.length / 8));
  for (let i = 0; i < f; i++) {
    w[i]! *= i / f;
    w[w.length - 1 - i]! *= i / f;
  }
  return w;
}
