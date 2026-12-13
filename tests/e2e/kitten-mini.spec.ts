// Real KittenTTS 2 Mini in a real browser (WASM): English, a Nano language and the languages Mini adds.
// Needs the pinned files in .models/ (scripts/fetch-models.ts); skipped where they are absent.
import { existsSync } from "node:fs";
import { expect, test } from "@playwright/test";
import {
  routeModels,
  startModelServer,
  type ModelServer,
} from "../helpers/model-files";

test.skip(
  !existsSync(".models/kitten-tts-2-mini/kitten_tts_2_mini.onnx") ||
    !existsSync(".models/espeak-ng/espeak-ng-5790a03d4477-b2/ko_dict"),
  "model files not downloaded",
);
test.setTimeout(300_000);
let server: ModelServer;
test.beforeAll(async () => void (server = await startModelServer()));
test.afterAll(() => server?.close());

const CASES: [string, string][] = [
  ["en-eleanor", "Hello, this is a short test of the system."],
  ["fr-camille", "Bonjour, ceci est un court test du système."],
  ["da-freja", "Hej, det her er en kort test af systemet."],
  ["fi-aino", "Hei, tämä on lyhyt järjestelmän testi."],
  ["nl-sanne", "Hallo, dit is een korte test van het systeem."],
  ["sv-astrid", "Hej, det här är ett kort test av systemet."],
  ["sw-zawadi", "Habari, huu ni jaribio fupi la mfumo."],
  ["tr-elif", "Merhaba, bu sistemin kısa bir testidir."],
  ["ko-seoyeon", "안녕하세요, 이것은 시스템의 짧은 테스트입니다."],
];

for (const [voice, text] of CASES) {
  test(`kitten mini ${voice}`, async ({ page }) => {
    await routeModels(page, server.port);
    await page.goto("/_dev/engine/");
    const r = await page.evaluate(
      (a) =>
        (
          window as unknown as {
            runEngine(o: unknown): Promise<Record<string, unknown>>;
          }
        ).runEngine(a),
      { engine: "kitten-mini", device: "wasm", voice, text, settings: {} },
    );
    expect(r["load"]).toMatchObject({ ok: true });
    expect((r["check"] as { ok: boolean }).ok, JSON.stringify(r["check"])).toBe(
      true,
    );
    expect(r["audioSec"] as number).toBeGreaterThan(1);
  });
}
