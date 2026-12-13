// Non-English voices of Kokoro and Kitten, now that our eSpeak NG build supplies the phonemes.
// Checks that each one loads, speaks and passes the audio self-check. Whether it sounds right
// needs a person who speaks the language.
import { existsSync } from "node:fs";
import { expect, test } from "@playwright/test";
import {
  routeModels,
  startModelServer,
  type ModelServer,
} from "../helpers/model-files";

test.skip(
  !existsSync(".models/espeak-ng") ||
    !existsSync(".models/kokoro-82m/onnx/model_quantized.onnx") ||
    !existsSync(".models/kitten-tts-2-nano/kitten_tts_2_nano_de.onnx"),
  "model files not downloaded",
);
test.setTimeout(300_000);
let server: ModelServer;
test.beforeAll(async () => void (server = await startModelServer()));
test.afterAll(() => server?.close());

const CASES: [string, string, string][] = [
  ["kokoro", "ef_dora", "Hola, esto es una prueba corta del sistema."],
  ["kokoro", "ff_siwis", "Bonjour, ceci est un court test du système."],
  ["kokoro", "hf_alpha", "नमस्ते, यह एक छोटा परीक्षण है।"],
  ["kokoro", "if_sara", "Ciao, questo è un breve test del sistema."],
  ["kokoro", "pf_dora", "Olá, este é um breve teste do sistema."],
  ["kitten", "de-anna", "Hallo, das ist ein kurzer Test des Systems."],
  ["kitten", "es-sofia", "Hola, esto es una prueba corta del sistema."],
  ["kitten", "fr-juliette", "Bonjour, ceci est un court test du système."],
  ["kitten", "hi-priya", "नमस्ते, यह एक छोटा परीक्षण है।"],
  ["kitten", "it-francesca", "Ciao, questo è un breve test del sistema."],
  ["kitten", "pt-juliana", "Olá, este é um breve teste do sistema."],
  ["kitten", "ru-olga", "Привет, это короткий тест системы."],
];

for (const [engine, voice, text] of CASES) {
  test(`${engine} ${voice}`, async ({ page }) => {
    await routeModels(page, server.port);
    await page.goto("/_dev/engine/");
    const r = await page.evaluate(
      (a) =>
        (
          window as unknown as {
            runEngine(o: unknown): Promise<Record<string, unknown>>;
          }
        ).runEngine(a),
      { engine, device: "wasm", voice, text, settings: {} },
    );
    console.log(
      engine,
      voice,
      JSON.stringify({
        ...r,
        check: (r["check"] as { ok: boolean; reasons?: string[] })?.ok,
      }),
    );
    expect(r["load"]).toMatchObject({ ok: true });
    expect((r["check"] as { ok: boolean }).ok, JSON.stringify(r["check"])).toBe(
      true,
    );
    expect(r["audioSec"] as number).toBeGreaterThan(1.5);
  });
}
