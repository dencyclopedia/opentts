// Sentence chunker shared by all engines (PLAN.md §5.6). Every chunk is a contiguous slice of the
// original text with its offsets, so the UI can highlight words and replay sentences (step 9).

import { ARTICLE, MONTH, NOUN } from "./normalize/de-nouns";

export interface TextChunk {
  /** Exactly text.slice(start, end), trimmed of outer whitespace. */
  text: string;
  start: number;
  end: number;
}

/** First-chunk cap for engines that are slow to start (about 5 s of work at most on a processor). */
export const FIRST_CHUNK_CHARS = 70;
/** The same for the slowest engine on a processor (KittenTTS 2 Mini: about 2x slower than real time). */
export const FIRST_CHUNK_CHARS_SLOW = 45;

export interface ChunkOptions {
  /** Hard limit per chunk (the engine's limit). Default 300. */
  maxChars?: number;
  /** Sentences shorter than this are merged with the next one when they fit. Default 40. */
  minChars?: number;
  /**
   * Cap on the FIRST chunk only. Slow engines (a processor takes about as long to make a sentence
   * as it takes to say it) start playing sooner when the first piece is short; the rest of that
   * sentence follows as one chunk. Cuts at clause punctuation, then spaces.
   */
  firstMaxChars?: number;
}

const ABBREVIATIONS = new Set([
  "mr",
  "mrs",
  "ms",
  "dr",
  "prof",
  "sr",
  "jr",
  "st",
  "vs",
  "etc",
  "e.g",
  "i.e",
  "no",
  "vol",
  "fig",
  "approx",
  "inc",
  "ltd",
  "co",
  "mt",
  "ft",
  "dept",
  "est",
  "u.s",
  "u.k",
  "a.m",
  "p.m",
  // Spanish, Portuguese, Italian, French
  "sra",
  "srta",
  "dra",
  "ud",
  "uds",
  "núm",
  "pág",
  "av",
  "avda",
  "aprox",
  "ej",
  "ex",
  "tel",
  "tél",
  "mme",
  "mlle",
  "env",
  "sig",
  "dott",
  "avv",
  "ing",
  "pag",
  // German
  "nr",
  "hr",
  "ca",
  "bzw",
  "ggf",
  "evtl",
  "inkl",
  "vgl",
  "str",
  "mio",
  "mrd",
  // Russian
  "ул",
  "кв",
  "стр",
  "им",
  "пр",
  "тел",
  "напр",
  // Hindi
  "डॉ",
  "प्रो",
  "नं",
]);
/** "3." or "XX." before a German noun, or after an article: an ordinal, not the end. */
const ORDINAL_BEFORE_NOUN = new RegExp(
  `(?:^|[\\s(–-])(?:\\d{1,3}|[IVX]+)\\.\\s(?:(?:bis|und|oder)\\s\\d{1,3}\\.\\s)?(?:${MONTH}|${NOUN})(?!\\p{L})`,
  "u",
);
const ORDINAL_AFTER_ARTICLE = new RegExp(
  `(?:^|\\s)${ARTICLE}\\s(?:\\d{1,3}|[IVX]+)\\.$`,
  "iu",
);
const TERMINATORS = new Set([".", "!", "?", "…", "。", "！", "？", "।", "؟"]);
const CLOSERS = new Set(['"', "'", ")", "]", "”", "’", "»", "」", "』"]);
const CJK_TERMINATORS = new Set(["。", "！", "？"]);

function isBoundary(text: string, i: number): boolean {
  const ch = text[i]!;
  if (!TERMINATORS.has(ch)) return false;
  if (ch !== ".") return true;
  const next = text[i + 1];
  const prev = text[i - 1] ?? "";
  // Decimal number: 3.5
  if (/\d/.test(prev) && next !== undefined && /\d/.test(next)) return false;
  // Initialisms like "U.S." and dotted abbreviations are handled via the word before the dot.
  let w = i - 1;
  while (w >= 0 && /[\p{L}\p{M}.]/u.test(text[w]!)) w--;
  const word = text.slice(w + 1, i).toLowerCase();
  if (ABBREVIATIONS.has(word)) {
    // An abbreviation still ends a sentence if followed by a capitalised word after a line end.
    return false;
  }
  const last = text.slice(i - Math.min(i, 14), i + 1);
  // A single letter: "J. Smith", "z. B.", "т. е.", "د. أحمد" ("я" is a word).
  if (/^[\p{Script=Latin}\p{Script=Cyrillic}د]$/u.test(word) && word !== "я")
    return false;
  if (/\.[^.]$/u.test(word)) return false;
  // "am 3. Oktober", "im 19. Jahrhundert"
  if (/(?:\d|[IVX])\.$/.test(last)) {
    const start = Math.max(last.lastIndexOf(" ", last.length - 2), 0);
    if (
      ORDINAL_BEFORE_NOUN.test(last.slice(start) + text.slice(i + 1, i + 40)) ||
      ORDINAL_AFTER_ARTICLE.test(text.slice(Math.max(0, i - 24), i + 1))
    )
      return false;
  }
  // Followed by a lowercase letter: probably not a sentence end ("e.g. this").
  const after = text.slice(i + 1, i + 40).match(/^[\s"'’”)\]]*([^\s"'’”)\]])/);
  if (after && /\p{Ll}/u.test(after[1]!) && next !== "\n") return false;
  return true;
}

/** Split into sentences (and paragraphs at line breaks) with offsets. */
export function splitSentences(text: string): TextChunk[] {
  const out: TextChunk[] = [];
  let start = 0;
  const push = (from: number, to: number) => {
    const raw = text.slice(from, to);
    const lead = raw.length - raw.trimStart().length;
    const trimmed = raw.trim();
    if (trimmed)
      out.push({
        text: trimmed,
        start: from + lead,
        end: from + lead + trimmed.length,
      });
  };
  let i = 0;
  while (i < text.length) {
    const ch = text[i]!;
    if (ch === "\n") {
      push(start, i);
      start = i + 1;
      i++;
      continue;
    }
    if (isBoundary(text, i)) {
      let j = i + 1;
      while (
        j < text.length &&
        (TERMINATORS.has(text[j]!) || CLOSERS.has(text[j]!))
      )
        j++;
      // After a latin terminator a space (or the end) is required; CJK terminators need nothing.
      if (j >= text.length || /\s/.test(text[j]!) || CJK_TERMINATORS.has(ch)) {
        push(start, j);
        start = j;
        i = j;
        continue;
      }
    }
    i++;
  }
  push(start, text.length);
  return out;
}

const lastMatch = (s: string, re: RegExp): number =>
  [...s.matchAll(re)].at(-1)?.index ?? -1;

/** Break a too-long span at clause punctuation, then spaces, then hard cuts (e.g. CJK). Never inside 1.250,50. */
function splitLong(
  text: string,
  from: number,
  to: number,
  max: number,
): TextChunk[] {
  const out: TextChunk[] = [];
  let s = from;
  while (to - s > max) {
    const window = text.slice(s, s + max);
    let cut = lastMatch(window, /[;:—、，]|,(?!\d)/g);
    if (cut < max * 0.3) cut = lastMatch(window, /(?<!\d) | (?!\d)/g);
    if (cut < max * 0.3) cut = window.lastIndexOf(" ");
    cut = cut < max * 0.3 ? max : cut + 1;
    const raw = text.slice(s, s + cut);
    const trimmed = raw.trim();
    if (trimmed) {
      const lead = raw.length - raw.trimStart().length;
      out.push({
        text: trimmed,
        start: s + lead,
        end: s + lead + trimmed.length,
      });
    }
    s += cut;
  }
  const raw = text.slice(s, to);
  const trimmed = raw.trim();
  if (trimmed) {
    const lead = raw.length - raw.trimStart().length;
    out.push({
      text: trimmed,
      start: s + lead,
      end: s + lead + trimmed.length,
    });
  }
  return out;
}

export function chunkText(text: string, opts: ChunkOptions = {}): TextChunk[] {
  const max = opts.maxChars ?? 300;
  const min = Math.min(opts.minChars ?? 40, max);
  const sentences = splitSentences(text).flatMap((s) =>
    s.text.length > max ? splitLong(text, s.start, s.end, max) : [s],
  );

  const out: TextChunk[] = [];
  for (const s of sentences) {
    const prev = out[out.length - 1];
    const sameParagraph = prev
      ? !text.slice(prev.end, s.start).includes("\n")
      : false;
    if (
      prev &&
      sameParagraph &&
      prev.text.length < min &&
      s.end - prev.start <= max
    ) {
      // Merge a short sentence with the one after it: one contiguous slice.
      out[out.length - 1] = {
        text: text.slice(prev.start, s.end),
        start: prev.start,
        end: s.end,
      };
    } else out.push(s);
  }

  const cap = opts.firstMaxChars;
  const first = out[0];
  if (cap && first && first.text.length > cap) {
    const [head] = splitLong(text, first.start, first.end, cap);
    if (head && head.end < first.end) {
      const raw = text.slice(head.end, first.end);
      const rest = raw.trim();
      if (rest) {
        const lead = raw.length - raw.trimStart().length;
        out.splice(0, 1, head, {
          text: rest,
          start: head.end + lead,
          end: head.end + lead + rest.length,
        });
      }
    }
  }
  return out;
}

export interface PreparedChunk extends TextChunk {
  index: number;
  total: number;
  /** What to feed the engine: the chunk after normalization. */
  spoken: string;
}

/** Chunk, then normalize each chunk for synthesis. Adapters call this at the start of speak(). */
export function prepareChunks(
  text: string,
  normalize: (t: string) => string,
  opts: ChunkOptions = {},
): PreparedChunk[] {
  const chunks = chunkText(text, opts);
  return chunks.map((c, index) => ({
    ...c,
    index,
    total: chunks.length,
    spoken: normalize(c.text),
  }));
}
