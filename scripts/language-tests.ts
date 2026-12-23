// Language tests (docs/SITE-PLAN.md §3.5): one voice per model reads a language's own lines
// (data/language-tests/lines.<lang>.json) in a real browser, with the settings the tool starts with.
// Usage: node scripts/language-tests.ts --lang=ja[,ko] [modelId ...]
// (needs `pnpm preview --port 4321` and the files in .models/).
// Writes public/models/language-tests/<lang>/<model>/*.mp3 (the language's own lines, shipped),
// .models/language-tests/... (the everyday sentences, only scored) and data/language-tests/clips.<lang>.json.
// Then score with scripts/language-score.py.
// --lines=money,money-fix renders only those lines again. With --speed: one engine at a time reads two everyday sentences; writes data/language-tests/speed.json.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import { encodeMp3 } from "../src/core/audio/mp3.ts";
import { routeModels, startModelServer } from "../tests/helpers/model-files.ts";

const ENGINE: Record<string, string> = {
  "supertonic-3": "supertonic",
  "kokoro-82m": "kokoro",
  "kitten-tts-2-nano": "kitten",
  "kitten-tts-2-mini": "kitten-mini",
  piper: "piper",
  "pocket-tts": "pocket",
  "espeak-ng": "espeak",
};
/** One voice per model that speaks the language (a woman's voice where the model has one). */
const VOICES: Record<string, Record<string, string>> = {
  es: {
    "kokoro-82m": "ef_dora",
    "kitten-tts-2-nano": "es-sofia",
    "kitten-tts-2-mini": "es-lucia",
    piper: "es_ES-davefx-medium",
    "espeak-ng": "es",
  },
  fr: {
    "kokoro-82m": "ff_siwis",
    "kitten-tts-2-nano": "fr-juliette",
    "kitten-tts-2-mini": "fr-camille",
    piper: "fr_FR-siwis-medium",
    "espeak-ng": "fr",
  },
  de: {
    "kitten-tts-2-nano": "de-anna",
    "kitten-tts-2-mini": "de-lena",
    piper: "de_DE-thorsten-medium",
    "pocket-tts": "default-de",
    "espeak-ng": "de",
  },
  pt: {
    "kokoro-82m": "pf_dora",
    "kitten-tts-2-nano": "pt-juliana",
    "kitten-tts-2-mini": "pt-beatriz",
    piper: "pt_BR-faber-medium",
    "pocket-tts": "default-pt",
    "espeak-ng": "pt-br",
  },
  it: {
    "kokoro-82m": "if_sara",
    "kitten-tts-2-nano": "it-francesca",
    "kitten-tts-2-mini": "it-giulia",
    piper: "it_IT-paola-medium",
    "pocket-tts": "default-it",
    "espeak-ng": "it",
  },
  ru: {
    "kitten-tts-2-nano": "ru-olga",
    "kitten-tts-2-mini": "ru-anastasia",
    piper: "ru_RU-denis-medium",
    "espeak-ng": "ru",
  },
  hi: {
    "kokoro-82m": "hf_alpha",
    "kitten-tts-2-nano": "hi-priya",
    "kitten-tts-2-mini": "hi-priya",
    "espeak-ng": "hi",
  },
  ko: { "kitten-tts-2-mini": "ko-seoyeon" },
  ja: {},
  ar: {},
};

interface Clip {
  model: string;
  voice: string;
  /** Line id; "<id>-fix" is the rewritten line, "e1".."e10" the everyday sentences. */
  line: string;
  file: string;
  seconds: number;
  /** Time to make the audio, divided by its length. */
  rtf: number;
  selfcheck: boolean;
}
type Dev = {
  openEngine(e: string, d: string): Promise<{ ok: boolean; id: number }>;
  closeEngine(id: number): void;
  speakOn(
    id: number,
    voice: string,
    text: string,
    settings: Record<string, unknown>,
  ): Promise<{
    sampleRate: number;
    ms: number;
    check: { ok: boolean };
    pcm16: string;
  }>;
};

const langs = process.argv
  .find((a) => a.startsWith("--lang="))
  ?.slice(7)
  .split(",");
if (!langs) throw new Error("--lang=<code> is required");
const lineIds = process.argv
  .find((a) => a.startsWith("--lines="))
  ?.slice(8)
  .split(",");
const speedOnly = process.argv.includes("--speed");
const only = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const registry = JSON.parse(readFileSync("registry/models.json", "utf8")) as {
  models: { id: string; settings: { key: string; default: unknown }[] }[];
};
const settingsOf = (model: string, language: string) => ({
  ...Object.fromEntries(
    registry.models
      .find((m) => m.id === model)!
      .settings.map((s) => [s.key, s.default]),
  ),
  ...(model === "supertonic-3" ? { language } : {}),
});

const server = await startModelServer();
const browser = await chromium.launch({
  ...(existsSync("/opt/pw-browsers/chromium")
    ? { executablePath: "/opt/pw-browsers/chromium" }
    : {}),
  args: ["--no-sandbox"],
});

const jobs = langs.flatMap((lang) =>
  Object.entries({ "supertonic-3": "F1", ...VOICES[lang]! })
    .filter(([m]) => !only.length || only.includes(m))
    .map(([model, voice]) => ({ lang, model, voice })),
);
const made: Record<string, Clip[]> = {};

async function render(job: { lang: string; model: string; voice: string }) {
  const { lang, model, voice } = job;
  const src = JSON.parse(
    readFileSync(`data/language-tests/lines.${lang}.json`, "utf8"),
  ) as {
    lines: { id: string; text: string; fix?: string }[];
    everyday: { id: string; text: string }[];
  };
  const items = [
    ...src.lines.flatMap((l) => [
      { id: l.id, text: l.text, ship: true },
      ...(l.fix ? [{ id: `${l.id}-fix`, text: l.fix, ship: true }] : []),
    ]),
    ...src.everyday.map((l) => ({ ...l, ship: false })),
  ].filter((x) => !lineIds || lineIds.includes(x.id));
  const page = await browser.newPage();
  await routeModels(page, server.port);
  await page.goto("http://localhost:4321/_dev/engine/");
  const opened = await page.evaluate(
    (e) => (window as never as Dev).openEngine(e, "wasm"),
    ENGINE[model]!,
  );
  if (!opened.ok) throw new Error(`${model} did not load`);
  const settings = settingsOf(model, lang);
  const speak = (text: string) =>
    page.evaluate(
      ([id, v, t, s]) =>
        (window as never as Dev).speakOn(
          id as number,
          v as string,
          t as string,
          s as Record<string, unknown>,
        ),
      [opened.id, voice, text, settings] as const,
    );
  if (speedOnly) {
    await speak(src.everyday[2]!.text); // warm-up
    let ms = 0;
    let seconds = 0;
    for (const it of src.everyday.slice(0, 2)) {
      const r = await speak(it.text);
      ms += r.ms;
      seconds += Buffer.from(r.pcm16, "base64").length / 2 / r.sampleRate;
    }
    await page.close();
    const file = "data/language-tests/speed.json";
    const all = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
    (all[lang] ??= {})[model] = Math.round((ms / 1000 / seconds) * 100) / 100;
    writeFileSync(file, JSON.stringify(all, null, 1) + "\n");
    console.log(lang, model, all[lang][model]);
    return;
  }
  await speak(items.at(-1)!.text); // warm-up, so the first clip is not timed cold
  for (const it of items) {
    const r = await speak(it.text).catch((e: Error) => e);
    if (r instanceof Error) {
      console.warn(`  ${lang} ${model} ${it.id}: ${r.message.split("\n")[0]}`);
      continue;
    }
    const pcm = new Int16Array(Buffer.from(r.pcm16, "base64").buffer.slice(0));
    const mp3 = await encodeMp3(
      Float32Array.from(pcm, (x) => x / 32767),
      r.sampleRate,
      { vbrQuality: 5 },
    );
    const file = `language-tests/${lang}/${model}/${it.id}.mp3`;
    const path = `${it.ship ? "public/models" : ".models"}/${file}`;
    mkdirSync(path.slice(0, path.lastIndexOf("/")), { recursive: true });
    writeFileSync(path, mp3);
    const seconds = pcm.length / r.sampleRate;
    (made[lang] ??= []).push({
      model,
      voice,
      line: it.id,
      file,
      seconds: Math.round(seconds * 100) / 100,
      rtf: Math.round((r.ms / 1000 / seconds) * 100) / 100,
      selfcheck: r.check.ok,
    });
  }
  await page.close();
  save(lang);
  console.log(`${lang} ${model} done`);
}

/** Write a language's clips; called after every model, so a stopped run keeps what it made. */
function save(lang: string) {
  const file = `data/language-tests/clips.${lang}.json`;
  const old: Clip[] =
    only.length && existsSync(file)
      ? (JSON.parse(readFileSync(file, "utf8")) as Clip[]).filter(
          (c) =>
            !only.includes(c.model) || (lineIds && !lineIds.includes(c.line)),
        )
      : [];
  const order = ["supertonic-3", ...Object.keys(VOICES[lang]!)];
  const clips = [...old, ...(made[lang] ?? [])].sort(
    (a, b) => order.indexOf(a.model) - order.indexOf(b.model),
  );
  writeFileSync(file, JSON.stringify(clips, null, 1) + "\n");
}

// Three engines at a time: the machine has four CPUs and each engine uses one.
const queue = [...jobs];
await Promise.all(
  Array.from({ length: speedOnly ? 1 : 3 }, async () => {
    for (let j; (j = queue.shift());) await render(j);
  }),
);
await browser.close();
server.close();
