// Speed lab (BUILD.md step 12b): load time, time to first audio and real-time factor per model on
// this machine, headless Chromium, WASM, one model at a time (no parallel load). Usage:
//   node scripts/speed-lab.ts      (needs `pnpm preview --port 4321` and the files in .models/)
// Output: data/speed/results.json and method.md. WebGPU is not measured here (no GPU in the
// sandbox); phones are measured by hand on /_dev/bench (not built yet) and added to the same file.
import { cpus, totalmem } from "node:os";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import { routeModels, startModelServer } from "../tests/helpers/model-files.ts";

const RUNS = 3;
const sentences = JSON.parse(
  readFileSync("data/samples/sentences.json", "utf8"),
).languages.en as string[];
const TEXT = `${sentences[0]} ${sentences[1]}`;
const PLAN: { model: string; engine: string; voice: string }[] = [
  { model: "supertonic-3", engine: "supertonic", voice: "F1" },
  { model: "kokoro-82m", engine: "kokoro", voice: "af_heart" },
  { model: "kitten-tts-2-nano", engine: "kitten", voice: "en-eleanor" },
  { model: "phonon-31m-en", engine: "phonon", voice: "NbpkqMVS3CJeq2j8" },
  { model: "piper", engine: "piper", voice: "en_US-ljspeech-medium" },
  { model: "espeak-ng", engine: "espeak", voice: "en-us" },
  { model: "pocket-tts", engine: "pocket", voice: "alba" },
];
const server = await startModelServer();
const browser = await chromium.launch({
  ...(existsSync("/opt/pw-browsers/chromium")
    ? { executablePath: "/opt/pw-browsers/chromium" }
    : {}),
  args: ["--no-sandbox"],
});
type R = {
  loadMs: number;
  firstMs: number;
  totalMs: number;
  audioSec: number;
  rtf: number;
  check: { ok: boolean };
};
const results = [];
for (const p of PLAN) {
  const runs: R[] = [];
  for (let i = 0; i < RUNS; i++) {
    const page = await browser.newPage();
    await routeModels(page, server.port);
    await page.goto("http://localhost:4321/_dev/engine/");
    // The first run per page downloads from the local server; later runs read the Cache Storage
    // only if the page profile persisted, so every run here is a cold-cache load from localhost.
    const r = (await page.evaluate(
      (a) =>
        (
          window as never as { runEngine(o: unknown): Promise<unknown> }
        ).runEngine(a),
      {
        engine: p.engine,
        device: "wasm",
        voice: p.voice,
        text: TEXT,
        settings: {},
      },
    )) as R;
    await page.close();
    runs.push(r);
  }
  const med = (k: keyof R) => {
    const s = runs.map((r) => r[k] as number).sort((a, b) => a - b);
    return Math.round(s[Math.floor(s.length / 2)]! * 1000) / 1000;
  };
  results.push({
    model: p.model,
    backend: "wasm",
    voice: p.voice,
    runs: RUNS,
    selfcheckPassed: runs.every((r) => r.check.ok),
    medianLoadMs: med("loadMs"),
    medianTimeToFirstAudioMs: med("firstMs"),
    medianRealTimeFactor: med("rtf"),
    medianAudioSec: med("audioSec"),
  });
  console.log(results.at(-1));
}
await browser.close();
server.close();
mkdirSync("data/speed", { recursive: true });
const env = {
  device: "headless Chromium on a shared cloud VM",
  cpu: cpus()[0]?.model ?? "unknown",
  cores: cpus().length,
  memoryGB: Math.round(totalmem() / 2 ** 30),
  measured: new Date().toISOString().slice(0, 10),
};
writeFileSync(
  "data/speed/results.json",
  JSON.stringify({ environment: env, text: TEXT, results }, null, 1) + "\n",
);
writeFileSync(
  "data/speed/method.md",
  `# Speed lab

Measured ${env.measured} on ${env.device} (${env.cores} cores, ${env.memoryGB} GB, ${env.cpu}).

- One engine at a time, headless Chromium, ONNX Runtime Web or the engine's own WASM, **single thread** (the site is not cross-origin isolated). Files come from a local server, so download time is excluded; \`loadMs\` is model parse and session creation only.
- Text: two English sentences (about 18 words). ${RUNS} runs per model in fresh pages; the table holds medians. Real-time factor = generation time / audio length (below 1 is faster than real time).
- Piper downloads and builds the voice session on the first sentence, so its time to first audio includes that (its \`loadMs\` is only the eSpeak data and the runtime).
- One representative English voice per model; voices of one model run at about the same speed.
- **Not measured:** WebGPU (no GPU here), Safari, Firefox, phones, low-end laptops. Those cells stay empty on the site until measured on real devices. Do not extrapolate these numbers to other CPUs: this is one device class (a shared server CPU).
- Sample size: ${RUNS} runs per cell. Self-check = the audio self-check in \`src/core/selfcheck.ts\`.
`,
);
