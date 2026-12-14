// Render the tricky-text lines (BUILD.md step 12d) with one representative English voice per model.
// Then run scripts/asr-wer.py to transcribe and score them (step 12c).
// Usage: node scripts/tricky-lab.ts [--lang=de] [modelId ...]   (needs `pnpm preview --port 4321` and the files in .models/)
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import { encodeMp3 } from "../src/core/audio/mp3.ts";
import { routeModels, startModelServer } from "../tests/helpers/model-files.ts";

// `--lang=de` renders the German lines with one German voice per model that speaks German.
const de = process.argv.includes("--lang=de");
const lines = JSON.parse(
  readFileSync(
    de ? "data/tricky/lines.de.json" : "data/tricky/lines.json",
    "utf8",
  ),
).lines as { id: string; text: string }[];
const ALL_DE = [
  { model: "kitten-tts-2-nano", engine: "kitten", voice: "de-anna" },
  { model: "kitten-tts-2-mini", engine: "kitten-mini", voice: "de-lena" },
  { model: "piper", engine: "piper", voice: "de_DE-thorsten-medium" },
  { model: "espeak-ng", engine: "espeak", voice: "de" },
  { model: "pocket-tts", engine: "pocket", voice: "default-de" },
];
const ALL_EN = [
  { model: "supertonic-3", engine: "supertonic", voice: "F1" },
  { model: "kokoro-82m", engine: "kokoro", voice: "af_heart" },
  { model: "kitten-tts-2-nano", engine: "kitten", voice: "en-eleanor" },
  { model: "phonon-31m-en", engine: "phonon", voice: "NbpkqMVS3CJeq2j8" },
  { model: "piper", engine: "piper", voice: "en_US-ljspeech-medium" },
  { model: "espeak-ng", engine: "espeak", voice: "en-us" },
  { model: "pocket-tts", engine: "pocket", voice: "alba" },
];
const ALL = de ? ALL_DE : ALL_EN;
const dir = de ? "tricky-de" : "tricky";
const clipsFile = de ? "data/tricky/clips.de.json" : "data/tricky/clips.json";
// Optional model ids as arguments: render only those and keep the other models' clips.
const only = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const PLAN = only.length ? ALL.filter((p) => only.includes(p.model)) : ALL;
const server = await startModelServer();
const browser = await chromium.launch({
  ...(existsSync("/opt/pw-browsers/chromium")
    ? { executablePath: "/opt/pw-browsers/chromium" }
    : {}),
  args: ["--no-sandbox"],
});
const clips: unknown[] = [];
await Promise.all(
  PLAN.map(async (p) => {
    const page = await browser.newPage();
    await routeModels(page, server.port);
    await page.goto("http://localhost:4321/_dev/engine/");
    const o = await page.evaluate(
      (a) =>
        (
          window as never as {
            openEngine(
              e: string,
              d: string,
            ): Promise<{ ok: boolean; id: number }>;
          }
        ).openEngine(a, "wasm"),
      p.engine,
    );
    if (!o.ok) throw new Error(`${p.model} did not load`);
    mkdirSync(`.models/${dir}/${p.model}`, { recursive: true });
    for (const l of lines) {
      const r = await page.evaluate(
        ([id, v, t]) =>
          (
            window as never as {
              speakOn(
                i: number,
                v: string,
                t: string,
              ): Promise<{
                sampleRate: number;
                check: { ok: boolean };
                pcm16: string;
              }>;
            }
          ).speakOn(id as number, v as string, t as string),
        [o.id, p.voice, l.text],
      );
      const pcm = new Int16Array(
        Buffer.from(r.pcm16, "base64").buffer.slice(0),
      );
      const mp3 = await encodeMp3(
        Float32Array.from(pcm, (x) => x / 32767),
        r.sampleRate,
      );
      const file = `${dir}/${p.model}/${l.id}.mp3`;
      writeFileSync(`.models/${file}`, mp3);
      clips.push({
        model: p.model,
        voice: p.voice,
        line: l.id,
        file,
        bytes: mp3.length,
        sha256: createHash("sha256").update(mp3).digest("hex"),
        seconds: Math.round((pcm.length / r.sampleRate) * 100) / 100,
        selfcheck: r.check.ok,
      });
    }
    console.log(`${p.model} done`);
    await page.close();
  }),
);
await browser.close();
server.close();
const kept = only.length
  ? (
      JSON.parse(readFileSync(clipsFile, "utf8")) as {
        model: string;
      }[]
    ).filter((c) => !only.includes(c.model))
  : [];
writeFileSync(clipsFile, JSON.stringify([...kept, ...clips], null, 1) + "\n");
console.log(`${clips.length} clips`);
