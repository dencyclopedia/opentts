// Raw data downloads (CC BY 4.0): the JSON files the site is built from, and CSV tables of the main ones.
import type { APIRoute } from "astro";
import {
  accuracy,
  accuracyDe,
  languageLabel,
  licenses,
  samplesManifest,
  shown,
  speed,
  testedLanguagesOf,
  tricky,
  trickyDe,
  trickyLines,
  trickyLinesDe,
  allVoices,
} from "../../content/data";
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

const FILES: Record<string, { type: string; body: () => string }> = {
  "speed.json": {
    type: "application/json",
    body: () => JSON.stringify(speed, null, 2),
  },
  "accuracy.json": {
    type: "application/json",
    body: () => JSON.stringify(accuracy, null, 2),
  },
  "accuracy-de.json": {
    type: "application/json",
    body: () => JSON.stringify(accuracyDe, null, 2),
  },
  "tricky-de.json": {
    type: "application/json",
    body: () =>
      JSON.stringify({ lines: trickyLinesDe.lines, clips: trickyDe }, null, 2),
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
