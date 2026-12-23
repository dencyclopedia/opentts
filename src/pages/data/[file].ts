// Raw data downloads (CC BY 4.0): the JSON files the site is built from, and CSV tables of the main ones.
import type { APIRoute } from "astro";
import {
  accuracy,
  langLab,
  languageLabel,
  licenses,
  samplesManifest,
  shown,
  speed,
  testedLanguagesOf,
  tricky,
  trickyLines,
  allVoices,
} from "../../content/data";
import { languageTests, testedLanguages } from "../../content/language-tests";
import changelog from "../../../data/changelog.json";

const name = (id: string) => shown.find((m) => m.id === id)?.name ?? id;
const csv = (rows: (string | number | boolean | null)[][]) =>
  rows
    .map((r) =>
      r
        .map((c) => {
          const s = c === null ? "" : String(c);
          return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
        })
        .join(","),
    )
    .join("\n") + "\n";

const LANG_FILES = Object.fromEntries(
  (["de", "es", "pt", "fr"] as const).flatMap((l) => [
    [
      `accuracy-${l}.json`,
      {
        type: "application/json",
        body: () => JSON.stringify(langLab[l].accuracy, null, 2),
      },
    ],
    [
      `tricky-${l}.json`,
      {
        type: "application/json",
        body: () =>
          JSON.stringify(
            { lines: langLab[l].lines.lines, clips: langLab[l].clips },
            null,
            2,
          ),
      },
    ],
  ]),
);

/** Language tests: every line, what was heard and the verdict, per model. */
const LANGUAGE_TESTS = Object.fromEntries(
  testedLanguages.map((l) => [
    `language-tests-${l}.json`,
    {
      type: "application/json",
      body: () => JSON.stringify(languageTests(l), null, 2),
    },
  ]),
);

const FILES: Record<string, { type: string; body: () => string }> = {
  ...LANG_FILES,
  ...LANGUAGE_TESTS,
  "speed.json": {
    type: "application/json",
    body: () => JSON.stringify(speed, null, 2),
  },
  "accuracy.json": {
    type: "application/json",
    body: () => JSON.stringify(accuracy, null, 2),
  },
  "tricky.json": {
    type: "application/json",
    body: () =>
      JSON.stringify({ lines: trickyLines.lines, clips: tricky }, null, 2),
  },
  "samples.json": {
    type: "application/json",
    body: () => JSON.stringify(samplesManifest, null, 2),
  },
  "licenses.json": {
    type: "application/json",
    body: () => JSON.stringify(licenses, null, 2),
  },
  "changelog.json": {
    type: "application/json",
    body: () => JSON.stringify(changelog, null, 2),
  },
  "speed.csv": {
    type: "text/csv",
    body: () =>
      csv([
        [
          "model",
          "backend",
          "runs",
          "median_load_ms",
          "median_time_to_first_audio_ms",
          "median_real_time_factor",
          "median_audio_sec",
        ],
        ...speed.results.map((r) => [
          name(r.model),
          r.backend,
          r.runs,
          r.medianLoadMs,
          r.medianTimeToFirstAudioMs,
          r.medianRealTimeFactor,
          r.medianAudioSec,
        ]),
      ]),
  },
  "accuracy.csv": {
    type: "text/csv",
    body: () =>
      csv([
        ["model", "category", "lines", "mean_word_error_rate", "reliable"],
        ...accuracy.cells.map((c) => [
          name(c.model),
          c.category,
          c.lines,
          c.meanWer,
          c.reliable,
        ]),
      ]),
  },
  "voices.csv": {
    type: "text/csv",
    body: () =>
      csv([
        [
          "model",
          "voice",
          "languages_tested",
          "gender_as_published",
          "accent",
          "licence",
          "commercial_use",
          "median_pitch_hz",
          "words_per_minute",
        ],
        ...allVoices().map(({ model, voice }) => [
          model.name,
          voice.name,
          testedLanguagesOf(model.id, voice.id)
            .map((c) => languageLabel(c))
            .join("; "),
          voice.genderAsPublished ?? voice.gender,
          voice.accent,
          voice.license.id,
          voice.license.commercialUse,
          voice.measured?.medianPitchHz ?? null,
          voice.measured?.wordsPerMinute ?? null,
        ]),
      ]),
  },
};

export const getStaticPaths = () =>
  Object.keys(FILES).map((file) => ({ params: { file } }));

export const GET: APIRoute = ({ params }) =>
  new Response(FILES[params.file!]!.body(), {
    headers: { "content-type": `${FILES[params.file!]!.type}; charset=utf-8` },
  });
