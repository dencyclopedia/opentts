// Our eSpeak NG build in a real browser: several languages, then the engines that use it.
import { existsSync, readdirSync } from "node:fs";
import { expect, test } from "@playwright/test";
import {
  routeModels,
  startModelServer,
  type ModelServer,
} from "../helpers/model-files";

test.skip(
  !existsSync(".models/espeak-ng") || !readdirSync(".models/espeak-ng").length,
  "eSpeak files not built",
);
test.setTimeout(120_000);
let server: ModelServer;
test.beforeAll(async () => void (server = await startModelServer()));
test.afterAll(() => server?.close());

test("phonemizes eight languages", async ({ page }) => {
  await routeModels(page, server.port);
  await page.goto("/_dev/engine/");
  const out = await page.evaluate(async () => {
    const w = window as unknown as {
      runPhonemize(l: string, t: string): Promise<string[]>;
    };
    const cases: [string, string][] = [
      ["en-us", "Hello world. How are you?"],
      ["en-gb", "Hello world"],
      ["de", "Hallo Welt"],
      ["es", "Hola mundo"],
      ["fr-fr", "Bonjour le monde"],
      ["hi", "नमस्ते दुनिया"],
      ["it", "Ciao mondo"],
      ["pt-br", "Olá mundo"],
      ["ru", "Привет мир"],
    ];
    const r: Record<string, string[]> = {};
    for (const [l, t] of cases) r[l] = await w.runPhonemize(l, t);
    return r;
  });
  console.log(JSON.stringify(out));
  expect(out["en-us"]).toEqual(["həlˈoʊ wˈɜːld", "hˈaʊ ɑːɹ juː"]);
  expect(out["de"]).toEqual(["hˈaloː vˈɛlt"]);
  expect(out["fr-fr"]).toEqual(["bɔ̃ʒˈuʁ lə- mˈɔ̃d"]);
  expect(out["ru"]).toEqual(["prʲivʲˈet mʲˈir"]);
  for (const l of Object.keys(out))
    expect(out[l]!.join("").length).toBeGreaterThan(3);
});
