// Render the tricky-text lines (BUILD.md step 12d) with one representative English voice per model.
// Then run scripts/asr-wer.py to transcribe and score them (step 12c).
// Usage: node scripts/tricky-lab.ts [--lang=de|es|pt|fr] [modelId ...]   (needs `pnpm preview --port 4321` and the files in .models/)
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import { encodeMp3 } from "../src/core/audio/mp3.ts";
import { routeModels, startModelServer } from "../tests/helpers/model-files.ts";

// `--lang=de|es|pt|fr` renders that language's lines with one voice per model that speaks it.
const lang =
  process.argv.find((a) => a.startsWith("--lang="))?.slice(7) ?? "en";
const suffix = lang === "en" ? "" : `.${lang}`;
const lines = JSON.parse(
  readFileSync(`data/tricky/lines${suffix}.json`, "utf8"),
).lines as { id: string; text: string }[];
const ALL_BY_LANG: Record<
  string,
  { model: string; engine: string; voice: string }[]
> = {
  en: [
    { model: "supertonic-3", engine: "supertonic", voice: "F1" },
    { model: "kokoro-82m", engine: "kokoro", voice: "af_heart" },
    { model: "kitten-tts-2-nano", engine: "kitten", voice: "en-eleanor" },
    { model: "phonon-31m-en", engine: "phonon", voice: "NbpkqMVS3CJeq2j8" },
    { model: "piper", engine: "piper", voice: "en_US-ljspeech-medium" },
    { model: "espeak-ng", engine: "espeak", voice: "en-us" },
    { model: "pocket-tts", engine: "pocket", voice: "alba" },
  ],
  de: [
    { model: "kitten-tts-2-nano", engine: "kitten", voice: "de-anna" },
    { model: "kitten-tts-2-mini", engine: "kitten-mini", voice: "de-lena" },
    { model: "piper", engine: "piper", voice: "de_DE-thorsten-medium" },
    { model: "espeak-ng", engine: "espeak", voice: "de" },
    { model: "pocket-tts", engine: "pocket", voice: "default-de" },
  ],
  es: [
    { model: "kitten-tts-2-nano", engine: "kitten", voice: "es-sofia" },
    { model: "kitten-tts-2-mini", engine: "kitten-mini", voice: "es-lucia" },
    { model: "piper", engine: "piper", voice: "es_ES-davefx-medium" },
    { model: "kokoro-82m", engine: "kokoro", voice: "ef_dora" },
    { model: "espeak-ng", engine: "espeak", voice: "es" },
  ],
  pt: [
    { model: "kitten-tts-2-nano", engine: "kitten", voice: "pt-juliana" },
    { model: "kitten-tts-2-mini", engine: "kitten-mini", voice: "pt-beatriz" },
    { model: "piper", engine: "piper", voice: "pt_BR-faber-medium" },
    { model: "kokoro-82m", engine: "kokoro", voice: "pf_dora" },
    { model: "pocket-tts", engine: "pocket", voice: "default-pt" },
    { model: "espeak-ng", engine: "espeak", voice: "pt-br" },
  ],
  fr: [
    { model: "kitten-tts-2-nano", engine: "kitten", voice: "fr-juliette" },
    { model: "kitten-tts-2-mini", engine: "kitten-mini", voice: "fr-camille" },
    { model: "piper", engine: "piper", voice: "fr_FR-siwis-medium" },
    { model: "kokoro-82m", engine: "kokoro", voice: "ff_siwis" },
    { model: "espeak-ng", engine: "espeak", voice: "fr" },
  ],
};
const ALL = ALL_BY_LANG[lang]!;
const dir = lang === "en" ? "tricky" : `tricky-${lang}`;
const clipsFile = `data/tricky/clips${suffix}.json`;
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
    for (const root of [".models", "public/models"])
      mkdirSync(`${root}/${dir}/${p.model}`, { recursive: true });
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
      // The bucket holds the first recordings (<line>.mp3); newer ones ship with the site.
      const file = `${dir}/${p.model}/${l.id}-r2.mp3`;
      writeFileSync(`.models/${file}`, mp3);
      writeFileSync(`public/models/${file}`, mp3);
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
