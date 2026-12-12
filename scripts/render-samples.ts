// Render preview samples (BUILD.md step 12a): three shared sentences per voice, in the voice's own
// language, through the real engine in a real browser (WASM), encoded to MP3 here.
// Usage: node scripts/render-samples.ts [modelId ...]   (needs `pnpm preview --port 4321` and the
// model files in .models/, see scripts/fetch-models.ts). Resumable: finished clips are skipped.
// Outputs: .models/samples/<model>/<voice>/<n>.mp3 (uploaded to the bucket, not committed),
// data/samples/manifest.json, data/samples/peaks/<model>.json, and the registry `sample` fields.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { chromium, type Page } from "@playwright/test";
import { encodeMp3 } from "../src/core/audio/mp3.ts";
import { routeModels, startModelServer } from "../tests/helpers/model-files.ts";

interface Voice {
  id: string;
  languages: string[];
  hidden?: boolean;
}
interface Model {
  id: string;
  voices: Voice[];
}
interface Clip {
  model: string;
  voice: string;
  n: number;
  language: string;
  text: string;
  file: string;
  bytes: number;
  sha256: string;
  seconds: number;
  rtf: number;
  selfcheck: boolean;
}

const ENGINE: Record<string, string> = {
  "kokoro-82m": "kokoro",
  "supertonic-3": "supertonic",
  "kitten-tts-2-nano": "kitten",
  "kitten-tts-2-mini": "kitten-mini",
  "phonon-31m-en": "phonon",
  piper: "piper",
  "espeak-ng": "espeak",
  "pocket-tts": "pocket",
};
/** Supertonic speaks 31 languages with one voice set; previews are rendered in English only. */
const ENGLISH_ONLY = new Set(["supertonic-3"]);
/**
 * Extra languages rendered for a few voices of a multilingual model, so a language page can
 * hear them. Clips live at samples/<model>/<voice>/<language>/<n>.mp3 and peaks are stored under
 * "<language>:<n>"; the primary clips keep their old paths and keys.
 */
const EXTRA: Record<string, { languages: string[]; voices: string[] }> = {
  "supertonic-3": { languages: ["ja", "ko", "ar"], voices: ["F1", "M1"] },
};

const sentences = JSON.parse(
  readFileSync("data/samples/sentences.json", "utf8"),
).languages as Record<string, string[]>;
const registry = JSON.parse(readFileSync("registry/models.json", "utf8")) as {
  models: Model[];
};
const manifestPath = "data/samples/manifest.json";
const manifest: Clip[] = existsSync(manifestPath)
  ? JSON.parse(readFileSync(manifestPath, "utf8"))
  : [];
const only = process.argv.slice(2);

const sha = (b: Uint8Array) => createHash("sha256").update(b).digest("hex");
const peaks = (pcm: Int16Array, bins = 64) =>
  Array.from({ length: bins }, (_, i) => {
    const a = Math.floor((i * pcm.length) / bins),
      b = Math.floor(((i + 1) * pcm.length) / bins);
    let m = 0;
    for (let j = a; j < b; j++) m = Math.max(m, Math.abs(pcm[j]!));
    return Math.round((m / 32767) * 100);
  });

const server = await startModelServer();
const browser = await chromium.launch({
  ...(existsSync("/opt/pw-browsers/chromium")
    ? { executablePath: "/opt/pw-browsers/chromium" }
    : {}),
  args: ["--no-sandbox"],
});

async function renderModel(model: Model) {
  const engine = ENGINE[model.id];
  if (!engine) return;
  const voices = model.voices.filter((v) => !v.hidden);
  const has = (v: string, language: string, n: number, primary: boolean) =>
    manifest.some(
      (c) =>
        c.model === model.id &&
        c.voice === v &&
        c.n === n &&
        (primary || c.language === language),
    );
  const jobs: { v: Voice; language: string; primary: boolean }[] = [];
  for (const v of voices) {
    const language = ENGLISH_ONLY.has(model.id)
      ? "en"
      : v.languages[0]!.split("-")[0]!;
    if (![1, 2, 3].every((n) => has(v.id, language, n, true)))
      jobs.push({ v, language, primary: true });
    const extra = EXTRA[model.id];
    if (extra && extra.voices.includes(v.id))
      for (const l of extra.languages)
        if (![1, 2, 3].every((n) => has(v.id, l, n, false)))
          jobs.push({ v, language: l, primary: false });
  }
  const todo = jobs;
  if (!todo.length)
    return console.log(`${model.id}: all ${voices.length} voices done`);
  const page: Page = await browser.newPage();
  await routeModels(page, server.port);
  await page.goto("http://localhost:4321/_dev/engine/");
  const opened = await page.evaluate(
    (e) =>
      (
        window as never as {
          openEngine(
            e: string,
            d: string,
          ): Promise<{ ok: boolean; id?: number }>;
        }
      ).openEngine(e, "wasm"),
    engine,
  );
  if (!opened.ok) throw new Error(`${model.id}: engine did not load`);
  const peaksFile = `data/samples/peaks/${model.id}.json`;
  const peaksAll: Record<
    string,
    Record<string | number, number[]>
  > = existsSync(peaksFile) ? JSON.parse(readFileSync(peaksFile, "utf8")) : {};
  for (const { v, language, primary } of todo) {
    const texts = sentences[language];
    if (!texts) {
      console.warn(`${model.id}/${v.id}: no sentences for ${language}`);
      continue;
    }
    for (let n = 1; n <= 3; n++) {
      const text = texts[n - 1]!;
      const r = await page.evaluate(
        ([id, voice, t]) =>
          (
            window as never as {
              speakOn(
                i: number,
                v: string,
                t: string,
              ): Promise<{
                sampleRate: number;
                ms: number;
                check: { ok: boolean };
                pcm16: string;
              }>;
            }
          ).speakOn(id as number, voice as string, t as string),
        [opened.id, v.id, text],
      );
      const pcm = new Int16Array(
        Buffer.from(r.pcm16, "base64").buffer.slice(0),
      );
      const f32 = Float32Array.from(pcm, (x) => x / 32767);
      const mp3 = await encodeMp3(f32, r.sampleRate);
      const dir = `.models/samples/${model.id}/${v.id}${primary ? "" : `/${language}`}`;
      mkdirSync(dir, { recursive: true });
      writeFileSync(`${dir}/${n}.mp3`, mp3);
      const seconds = pcm.length / r.sampleRate;
      const clip: Clip = {
        model: model.id,
        voice: v.id,
        n,
        language,
        text,
        file: `samples/${model.id}/${v.id}/${primary ? "" : `${language}/`}${n}.mp3`,
        bytes: mp3.length,
        sha256: sha(mp3),
        seconds: Math.round(seconds * 100) / 100,
        rtf: Math.round((r.ms / 1000 / seconds) * 100) / 100,
        selfcheck: r.check.ok,
      };
      const i = manifest.findIndex(
        (c) =>
          c.model === clip.model &&
          c.voice === clip.voice &&
          c.n === n &&
          c.language === language,
      );
      if (i >= 0) manifest[i] = clip;
      else manifest.push(clip);
      (peaksAll[v.id] ??= {})[primary ? n : `${language}:${n}`] = peaks(pcm);
      if (!clip.selfcheck)
        console.warn(`  self-check FAILED ${model.id}/${v.id}/${n}`);
    }
    mkdirSync("data/samples/peaks", { recursive: true });
    writeFileSync(peaksFile, JSON.stringify(peaksAll));
    writeFileSync(manifestPath, JSON.stringify(manifest, null, 1) + "\n");
    console.log(`${model.id}/${v.id}/${language} done`);
  }
  await page.close();
}

const models = registry.models.filter(
  (m) => ENGINE[m.id] && (!only.length || only.includes(m.id)),
);
// Three models at a time: the machine has four CPUs and each engine is single-threaded.
const queue = [...models];
await Promise.all(
  Array.from({ length: 3 }, async () => {
    for (let m; (m = queue.shift());) await renderModel(m);
  }),
);
await browser.close();
server.close();

// Registry: point each voice at its first sample.
for (const m of registry.models)
  for (const v of m.voices as (Voice & {
    sample?: string | null;
    sampleText?: string | null;
  })[]) {
    const c = manifest.find(
      (x) => x.model === m.id && x.voice === v.id && x.n === 1,
    );
    if (c) {
      v.sample = c.file;
      v.sampleText = c.text;
    }
  }
writeFileSync("registry/models.json", JSON.stringify(registry, null, 2) + "\n");
console.log(`manifest: ${manifest.length} clips`);
