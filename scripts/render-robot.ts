// Render the robot voice recipes (src/content/robot-recipes.ts) through the real eSpeak NG engine in a real
// browser and the real effect code, to MP3 files the page can play: public/robot/<slug>.mp3, plus the
// waveform peaks and sizes in src/content/robot-recipes.generated.json.
// Usage: node scripts/render-robot.ts   (needs `node scripts/serve-dist.mjs 4321` or `pnpm preview --port 4321`
// and .models/espeak-ng, see scripts/fetch-models.ts).
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import { applyRobot, NO_EFFECTS } from "../src/core/audio/effects.ts";
import { encodeMp3 } from "../src/core/audio/mp3.ts";
import { RECIPES, RECIPE_TEXT } from "../src/content/robot-recipes.ts";
import { routeModels, startModelServer } from "../tests/helpers/model-files.ts";

const server = await startModelServer();
const browser = await chromium.launch({
  ...(existsSync("/opt/pw-browsers/chromium")
    ? { executablePath: "/opt/pw-browsers/chromium" }
    : {}),
  args: ["--no-sandbox"],
});
const page = await browser.newPage();
await routeModels(page, server.port);
await page.goto("http://localhost:4321/_dev/engine/");
type W = {
  openEngine(e: string, d: string): Promise<{ ok: boolean; id?: number }>;
  speakOn(
    id: number,
    v: string,
    t: string,
    s: Record<string, unknown>,
  ): Promise<{ sampleRate: number; pcm16: string }>;
};
const opened = await page.evaluate(() =>
  (window as never as W).openEngine("espeak", "wasm"),
);
if (!opened.ok) throw new Error("eSpeak did not load");
mkdirSync("public/robot", { recursive: true });
const generated: Record<
  string,
  { seconds: number; bytes: number; peaks: number[] }
> = {};
for (const r of RECIPES) {
  const out = await page.evaluate(
    ([id, voice, text, settings]) =>
      (window as never as W).speakOn(
        id as number,
        voice as string,
        text as string,
        settings as Record<string, unknown>,
      ),
    [opened.id, r.voice, RECIPE_TEXT, { rate: r.rate, pitch: r.pitch }],
  );
  const pcm = new Int16Array(Buffer.from(out.pcm16, "base64").buffer.slice(0));
  const raw = Float32Array.from(pcm, (x) => x / 32767);
  const y = applyRobot(raw, out.sampleRate, { ...NO_EFFECTS, ...r.fx });
  const mp3 = await encodeMp3(y, out.sampleRate);
  writeFileSync(`public/robot/${r.slug}.mp3`, mp3);
  const bins = 64;
  const peaks = Array.from({ length: bins }, (_, i) => {
    const a = Math.floor((i * y.length) / bins);
    const b = Math.floor(((i + 1) * y.length) / bins);
    let m = 0;
    for (let j = a; j < b; j++) m = Math.max(m, Math.abs(y[j]!));
    return Math.round(m * 100);
  });
  generated[r.slug] = {
    seconds: Number((y.length / out.sampleRate).toFixed(2)),
    bytes: mp3.length,
    peaks,
  };
  console.log(r.slug, generated[r.slug]!.seconds, "s", mp3.length, "bytes");
}
writeFileSync(
  "src/content/robot-recipes.generated.json",
  JSON.stringify(generated, null, 1) + "\n",
);
await browser.close();
server.close();
