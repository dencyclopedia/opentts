// Kokoro text front end: punctuation tidy-up, eSpeak NG phonemes, and the character tokenizer.
// The cleaning rules and the phoneme fix-ups follow `kokoro-js` (Apache-2.0, © hexgrad and the
// kokoro-js authors; see NOTICE.md): the model was trained on text prepared this way.

export const KOKORO_MAX_TOKENS = 510;

/**
 * Voice id prefix (first letter) to the eSpeak NG language it needs; null = no front end yet. The
 * `phonemizer` package bundles only the English eSpeak data, so only a and b work today. The other
 * languages need a multilingual eSpeak NG build (BUILD.md step 10h); j and z need a separate G2P.
 */
export const VOICE_LANG: Record<string, string | null> = {
  a: "en-us",
  b: "en",
  e: null,
  f: null,
  h: null,
  i: null,
  p: null,
  j: null,
  z: null,
};

export const voiceLanguage = (voiceId: string): string | null =>
  VOICE_LANG[voiceId.charAt(0)] ?? null;

const PUNCT = ';:,.!?¡¿—…"«»“”(){}[]';
const PUNCT_RUN = new RegExp(
  `(\\s*[${PUNCT.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}]+\\s*)+`,
  "g",
);

/** Quote, bracket, title and whitespace clean-up applied before phonemizing. */
export function tidy(text: string): string {
  return text
    .replace(/[‘’]/g, "'")
    .replace(/«/g, "“")
    .replace(/»/g, "”")
    .replace(/[“”]/g, '"')
    .replace(/\(/g, "«")
    .replace(/\)/g, "»")
    .replace(/、/g, ", ")
    .replace(/。/g, ". ")
    .replace(/！/g, "! ")
    .replace(/，/g, ", ")
    .replace(/：/g, ": ")
    .replace(/；/g, "; ")
    .replace(/？/g, "? ")
    .replace(/[^\S \n]/g, " ")
    .replace(/ {2,}/g, " ")
    .replace(/(?<=\n) +(?=\n)/g, "")
    .replace(/\bD[Rr]\.(?= [A-Z])/g, "Doctor")
    .replace(/\b(?:Mr\.|MR\.(?= [A-Z]))/g, "Mister")
    .replace(/\b(?:Ms\.|MS\.(?= [A-Z]))/g, "Miss")
    .replace(/\b(?:Mrs\.|MRS\.(?= [A-Z]))/g, "Mrs")
    .replace(/\betc\.(?! [A-Z])/gi, "etc")
    .trim();
}

/** Split into runs of punctuation (kept as is) and text (to be phonemized). */
export function splitPunctuation(
  text: string,
): { match: boolean; text: string }[] {
  const out: { match: boolean; text: string }[] = [];
  let last = 0;
  for (const m of text.matchAll(PUNCT_RUN)) {
    const s = m[0];
    if (last < m.index)
      out.push({ match: false, text: text.slice(last, m.index) });
    if (s.length > 0) out.push({ match: true, text: s });
    last = m.index + s.length;
  }
  if (last < text.length) out.push({ match: false, text: text.slice(last) });
  return out;
}

/** Fix-ups on eSpeak output so it matches Kokoro's phoneme set. */
export function fixPhonemes(ph: string, british: boolean): string {
  let s = ph
    .replace(/kəkˈoːɹoʊ/g, "kˈoʊkəɹoʊ")
    .replace(/kəkˈɔːɹəʊ/g, "kˈəʊkəɹəʊ")
    .replace(/ʲ/g, "j")
    .replace(/r/g, "ɹ")
    .replace(/x/g, "k")
    .replace(/ɬ/g, "l")
    .replace(/(?<=[a-zɹː])(?=hˈʌndɹɪd)/g, " ")
    .replace(/ z(?=[;:,.!?¡¿—…"«»“” ]|$)/g, "z");
  if (!british) s = s.replace(/(?<=nˈaɪn)ti(?!ː)/g, "di");
  return s.trim();
}

export type Phonemizer = (text: string, language: string) => Promise<string[]>;

/** Text to Kokoro phonemes for a voice, or null when the voice's language has no front end yet. */
export async function phonemizeFor(
  text: string,
  voiceId: string,
  phonemize: Phonemizer,
): Promise<string | null> {
  const lang = voiceLanguage(voiceId);
  if (!lang) return null;
  const parts = splitPunctuation(tidy(text));
  const out = await Promise.all(
    parts.map(async (p) =>
      p.match ? p.text : (await phonemize(p.text, lang)).join(" "),
    ),
  );
  return fixPhonemes(out.join(""), lang === "en");
}

export interface Vocab {
  [char: string]: number;
}

/** Characters to ids (unknown characters are dropped), wrapped in the pad id 0 at both ends. */
export function tokenize(phonemes: string, vocab: Vocab): number[] {
  const ids: number[] = [];
  for (const ch of phonemes) {
    const id = vocab[ch];
    if (id !== undefined) ids.push(id);
  }
  return [0, ...ids.slice(0, KOKORO_MAX_TOKENS), 0];
}
