// Real Piper voices in a real browser (WASM). Needs .models/piper (see docs/spikes/piper.md).
import { existsSync } from "node:fs";
import { expect, test } from "@playwright/test";
import {
  routeModels,
  startModelServer,
  type ModelServer,
} from "../helpers/model-files";

test.skip(
  !existsSync(
    ".models/piper/en_US-ljspeech-medium/en_US-ljspeech-medium.onnx",
  ) || !existsSync(".models/espeak-ng"),
  "model files not downloaded",
);
test.setTimeout(300_000);
let server: ModelServer;
test.beforeAll(async () => void (server = await startModelServer()));
test.afterAll(() => server?.close());

const CASES: [string, string][] = [
  [
    "en_US-ljspeech-medium",
    "Hello from the test. Nothing in this sentence should ever leave the browser. Is that clear, or not?",
  ],
  [
    "en_GB-alba-medium",
    "Good morning, and welcome to the short test of this voice.",
  ],
  [
    "en_GB-cori-medium",
    "Good morning, and welcome to the short test of this voice.",
  ],
  [
    "de_DE-thorsten-medium",
    "Guten Tag, das ist ein kurzer Test dieser Stimme.",
  ],
  ["es_ES-davefx-medium", "Buenos días, esta es una breve prueba de esta voz."],
  ["fr_FR-siwis-medium", "Bonjour, ceci est un court test de cette voix."],
  ["it_IT-paola-medium", "Buongiorno, questo è un breve test di questa voce."],
  ["pt_BR-faber-medium", "Bom dia, este é um teste curto desta voz."],
  ["ru_RU-denis-medium", "Доброе утро, это короткий тест этого голоса."],
];

for (const [voice, text] of CASES) {
  test(`speaks ${voice} and no request carries the text`, async ({ page }) => {
    const seen: { url: string; body: string | null; method: string }[] = [];
    page.on("request", (r) =>
      seen.push({ url: r.url(), body: r.postData(), method: r.method() }),
    );
    await routeModels(page, server.port);
    await page.goto("/_dev/engine/");
    const r = await page.evaluate(
      (a) =>
        (
          window as unknown as {
            runEngine(o: unknown): Promise<Record<string, unknown>>;
          }
        ).runEngine(a),
      { engine: "piper", device: "wasm", voice, text, settings: {} },
    );
    console.log(
      voice,
      JSON.stringify({ ...r, check: (r["check"] as { ok: boolean })?.ok }),
    );
    expect(r["load"]).toMatchObject({ ok: true, device: "wasm" });
    expect((r["check"] as { ok: boolean }).ok, JSON.stringify(r["check"])).toBe(
      true,
    );
    expect(r["audioSec"] as number).toBeGreaterThan(1.5);
    const origin = new URL(page.url()).origin;
    for (const q of seen.filter(
      (x) =>
        !/^https:\/\/(www\.googletagmanager\.com|(www|region1)\.google-analytics\.com|analytics\.google\.com)\//.test(
          x.url,
        ),
    )) {
      expect(
        q.url.startsWith(origin) ||
          q.url.startsWith("blob:") ||
          q.url.startsWith("data:"),
      ).toBe(true);
      expect(decodeURIComponent(q.url)).not.toContain("Nothing in this");
      expect(q.method === "GET" || q.method === "HEAD").toBe(true);
    }
  });
}
