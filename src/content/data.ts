// Build-time loaders over registry/ and data/ (docs/SEO.md §3: numbers come from here, never typed in).
import speed from "../../data/speed/results.json";
import accuracy from "../../data/accuracy/results.json";
import accuracyDe from "../../data/accuracy/results.de.json";
import accuracyEs from "../../data/accuracy/results.es.json";
import accuracyPt from "../../data/accuracy/results.pt.json";
import accuracyFr from "../../data/accuracy/results.fr.json";
import trickyLinesDe from "../../data/tricky/lines.de.json";
import trickyLinesEs from "../../data/tricky/lines.es.json";
import trickyLinesPt from "../../data/tricky/lines.pt.json";
import trickyLinesFr from "../../data/tricky/lines.fr.json";
import trickyDe from "../../data/tricky/clips.de.json";
import trickyEs from "../../data/tricky/clips.es.json";
import trickyPt from "../../data/tricky/clips.pt.json";
import trickyFr from "../../data/tricky/clips.fr.json";
import tricky from "../../data/tricky/clips.json";
import trickyLines from "../../data/tricky/lines.json";
import licenses from "../../data/licenses/table.json";
import samplesManifest from "../../data/samples/manifest.json";
import sentences from "../../data/samples/sentences.json";
import devices from "../../data/devices/latest.json";
import votes from "../../data/votes/latest.json";
import { gpuDownloadBytes, typicalDownloadBytes } from "../tool/catalog";
import {
  baseLanguage,
  computeCounts,
  visibleModels,
  visibleVoices,
  type Model,
  type Voice,
} from "../core/registry";

/** Per-language accuracy lab (docs: data/accuracy/method.<lang>.md). */
export const langLab = {
  de: { accuracy: accuracyDe, lines: trickyLinesDe, clips: trickyDe },
  es: { accuracy: accuracyEs, lines: trickyLinesEs, clips: trickyEs },
  pt: { accuracy: accuracyPt, lines: trickyLinesPt, clips: trickyPt },
  fr: { accuracy: accuracyFr, lines: trickyLinesFr, clips: trickyFr },
};

export {
  speed,
  accuracy,
  tricky,
  trickyLines,
  licenses,
  samplesManifest,
  sentences,
  devices,
  votes,
};
export { visibleVoices, baseLanguage };
export type { Model, Voice };

/** Where pre-rendered clips are served from (same origin, see worker/index.ts). */
export const mediaUrl = (path: string): string => `/models/${path}`;

/**
 * Languages count only where a pre-rendered clip exists and passed the audio self-check: the
 * registry also holds languages an author claims but we have not run (Supertonic's 31).
 */
const testedByVoice = new Map<string, Set<string>>();
for (const r of samplesManifest)
  if (r.selfcheck) {
    const k = `${r.model}/${r.voice}`;
    if (!testedByVoice.has(k)) testedByVoice.set(k, new Set());
    testedByVoice.get(k)!.add(r.language);
  }
/** Languages in which this voice has a clip that passed the self-check. */
export const testedLanguagesOf = (
  modelId: string,
  voiceId: string,
): string[] => [...(testedByVoice.get(`${modelId}/${voiceId}`) ?? [])];

function tested() {
  const base = computeCounts();
  const perLanguage: Record<string, number> = {};
  for (const [k, langs] of testedByVoice) {
    const modelId = k.split("/")[0]!;
    if (!base.perModel[modelId] && base.perModel[modelId] !== 0) continue;
    if (!shownIds.has(modelId)) continue;
    for (const l of langs) perLanguage[l] = (perLanguage[l] ?? 0) + 1;
  }
  return { ...base, n_languages: Object.keys(perLanguage).length, perLanguage };
}
const shownIds = new Set(visibleModels().map((m) => m.id));
export const counts = tested();

const NAMES: Record<string, string> = {
  en: "English",
  es: "Spanish",
  fr: "French",
  de: "German",
  pt: "Portuguese",
  it: "Italian",
  hi: "Hindi",
  ja: "Japanese",
  zh: "Chinese",
  ko: "Korean",
  ar: "Arabic",
  ru: "Russian",
  nl: "Dutch",
  pl: "Polish",
  tr: "Turkish",
  uk: "Ukrainian",
  vi: "Vietnamese",
  id: "Indonesian",
  sv: "Swedish",
  da: "Danish",
  fi: "Finnish",
  sw: "Swahili",
  cs: "Czech",
  el: "Greek",
  hu: "Hungarian",
  ro: "Romanian",
  bg: "Bulgarian",
  hr: "Croatian",
  sk: "Slovak",
  sl: "Slovenian",
  lt: "Lithuanian",
  lv: "Latvian",
  et: "Estonian",
};
export const languageLabel = (code: string, locale = "en"): string => {
  if (locale !== "en") {
    try {
      const n = new Intl.DisplayNames([locale], { type: "language" }).of(
        baseLanguage(code),
      );
      if (n && n !== code)
        return n.charAt(0).toLocaleUpperCase(locale) + n.slice(1);
    } catch {
      /* unknown code: fall through to the English name */
    }
  }
  return NAMES[baseLanguage(code)] ?? code;
};

export const mb = (bytes: number): string =>
  bytes >= 1e9
    ? `${(bytes / 1e9).toFixed(1)} GB`
    : `${Math.round(bytes / 1e6)} MB`;

/**
 * What a visitor downloads on a first run, smallest and largest case: every file one run needs added
 * up (Supertonic needs four ONNX files, KittenTTS the model plus one language's voices), never the
 * size of a single file.
 */
export function modelBytes(m: Model): { min: number; max: number } {
  const bytes = (re: RegExp) =>
    m.weights.filter((x) => re.test(x.variant)).map((x) => x.bytes);
  const top = (xs: number[]) => (xs.length ? Math.max(...xs) : 0);
  const min = typicalDownloadBytes(m);
  const gpu = gpuDownloadBytes(m); // the graphics card uses another file than the processor
  const max =
    gpu > 0
      ? gpu
      : m.family === "kitten"
        ? top(bytes(/^wasm-/)) + top(bytes(/^config$/)) + top(bytes(/^voices-/))
        : m.family === "piper"
          ? top(bytes(/^voice-model$/)) + top(bytes(/^voice-config$/))
          : m.family === "espeak"
            ? top(bytes(/^runtime$/)) +
              top(bytes(/^data$/)) +
              top(bytes(/^dict$/))
            : min;
  return { min: Math.min(min, max), max: Math.max(min, max) };
}

/** "65 MB", or "83–92 MB" when it depends on the language or the device. */
export const sizeRange = (b: { min: number; max: number }): string =>
  !b.max
    ? "–"
    : mb(b.min) === mb(b.max)
      ? mb(b.max)
      : `${mb(b.min)}–${mb(b.max)}`;

export const shown = visibleModels();
export const modelsOfSlug = (slug: string): Model[] =>
  shown.filter((m) => m.pageSlug === slug);

function peaksFor(modelId: string): Record<string, Record<string, number[]>> {
  const files = import.meta.glob("../../data/samples/peaks/*.json", {
    eager: true,
    import: "default",
  }) as Record<string, Record<string, Record<string, number[]>>>;
  return files[`../../data/samples/peaks/${modelId}.json`] ?? {};
}

type SpeedRow = (typeof speed.results)[number];
export const speedOf = (modelId: string): SpeedRow | undefined =>
  speed.results.find((r) => r.model === modelId);

export const trickyFor = (modelId: string) =>
  tricky.filter((c) => c.model === modelId);

export function allVoices(): { model: Model; voice: Voice }[] {
  return shown.flatMap((model) =>
    visibleVoices(model).map((voice) => ({ model, voice })),
  );
}

export function voicesForLanguage(lang: string) {
  return allVoices().filter(({ model, voice }) =>
    testedLanguagesOf(model.id, voice.id).includes(lang),
  );
}

export const CATEGORY_ORDER = [
  "numbers",
  "dates",
  "names",
  "abbreviations",
  "long sentences",
];

type SampleRow = (typeof samplesManifest)[number];
const sampleIndex = new Map<string, SampleRow>();
// The first row of a voice and sentence is its primary-language clip; clips in extra languages
// (render-samples.ts EXTRA) come later and must not replace it.
for (const s of samplesManifest) {
  const k = `${s.model}/${s.voice}/${s.n}`;
  if (!sampleIndex.has(k)) sampleIndex.set(k, s);
}

/** Waveform peaks of a clip in a given language (extra-language clips are stored as "<lang>:<n>"). */
export function clipPeaks(
  modelId: string,
  voiceId: string,
  language: string,
  n = 1,
): number[] {
  const byClip = peaksFor(modelId)[voiceId] ?? {};
  return (byClip[`${language}:${n}`] ?? byClip[String(n)] ?? []).map(
    (p) => p / 100,
  );
}

/** The pre-rendered clip of a voice (sentence 1 unless given) with its waveform peaks. */
export function sampleOf(modelId: string, voiceId: string, n = 1) {
  const row = sampleIndex.get(`${modelId}/${voiceId}/${n}`);
  if (!row) return null;
  const peaks = (peaksFor(modelId)[voiceId]?.[String(n)] ?? []).map(
    (p) => p / 100,
  );
  return {
    src: mediaUrl(row.file),
    seconds: row.seconds,
    peaks,
    text: row.text,
  };
}

/** Up to `n` voices, taking turns across models so one model does not fill the strip. */
export function featuredVoices(n: number, lang?: string) {
  const pools = shown
    .map((model) => ({
      model,
      voices: visibleVoices(model).filter(
        (v) =>
          sampleOf(model.id, v.id) &&
          (!lang || testedLanguagesOf(model.id, v.id).includes(lang)),
      ),
    }))
    .filter((p) => p.voices.length);
  const out: { model: Model; voice: Voice }[] = [];
  for (let i = 0; out.length < n && pools.some((p) => i < p.voices.length); i++)
    for (const p of pools)
      if (out.length < n && i < p.voices.length)
        out.push({ model: p.model, voice: p.voices[i]! });
  return out;
}

/** Languages that have shipped voices, most voices first. */
const languagesWithVoices = Object.entries(counts.perLanguage)
  .sort((a, b) => b[1] - a[1])
  .map(([code, voices]) => ({ code, label: languageLabel(code), voices }));

/** The same list with names in a page language. */
export const languagesWithVoicesIn = (locale: string) =>
  languagesWithVoices.map((l) => ({
    ...l,
    label: languageLabel(l.code, locale),
  }));
