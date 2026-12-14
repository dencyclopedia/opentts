// Real Pocket TTS in a real browser (WASM, int8). Needs the pinned files in .models/pocket-tts/;
// skipped where they are absent.
import { existsSync } from "node:fs";
import { expect, test } from "@playwright/test";
import {
  routeModels,
  startModelServer,
  type ModelServer,
} from "../helpers/model-files";

test.skip(
  !existsSync(".models/pocket-tts/flow_lm_main_int8.onnx"),
  "model files not downloaded",
);
test.setTimeout(300_000);

const TEXT =
  "Hello from the test. Nothing in this sentence should ever leave the browser.";
let server: ModelServer;
test.beforeAll(async () => void (server = await startModelServer()));
test.afterAll(() => server?.close());

test("speaks on WASM and no request carries the text", async ({ page }) => {
  const seen: { url: string; body: string | null; method: string }[] = [];
  page.on("request", (r) =>
    seen.push({ url: r.url(), body: r.postData(), method: r.method() }),
  );
  await routeModels(page, server.port);
  await page.goto("/_dev/engine/");
  const r = await page.evaluate(
    (text) =>
      (
        window as unknown as {
          runEngine(o: unknown): Promise<Record<string, unknown>>;
        }
      ).runEngine({
        engine: "pocket",
        device: "wasm",
        text,
        voice: "alba",
        settings: { temperature: 0.3 },
      }),
    TEXT,
  );
  console.log(JSON.stringify({ ...r, check: undefined }));
  expect(r["load"]).toMatchObject({ ok: true, device: "wasm" });
  expect(r["sampleRate"]).toBe(24000);
  expect((r["check"] as { ok: boolean }).ok, JSON.stringify(r["check"])).toBe(
    true,
  );
  expect(r["audioSec"] as number).toBeGreaterThan(3);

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
    expect(decodeURIComponent(q.url)).not.toContain("Nothing in this sentence");
    expect(q.method === "GET" || q.method === "HEAD").toBe(true);
    expect(q.body ?? "").not.toContain("Nothing in this sentence");
  }
});

test("a second voice speaks too", async ({ page }) => {
  await routeModels(page, server.port);
  await page.goto("/_dev/engine/");
  const r = await page.evaluate(() =>
    (
      window as unknown as {
        runEngine(o: unknown): Promise<Record<string, unknown>>;
      }
    ).runEngine({
      engine: "pocket",
      device: "wasm",
      text: "A second voice, with a question: does it sound different?",
      voice: "javert",
      settings: {},
    }),
  );
  expect((r["check"] as { ok: boolean }).ok, JSON.stringify(r["check"])).toBe(
    true,
  );
});

test("German, Italian and Portuguese speak with their default voice and switch back to English", async ({
  page,
}) => {
  await routeModels(page, server.port);
  await page.goto("/_dev/engine/");
  const r = await page.evaluate(async () => {
    const w = window as unknown as {
      openEngine(e: string, d: string): Promise<{ ok: boolean; id: number }>;
      speakOn(
        id: number,
        voice: string,
        text: string,
      ): Promise<{ check: { ok: boolean }; ms: number }>;
    };
    const o = await w.openEngine("pocket", "wasm");
    const out: Record<string, boolean> = {};
    for (const [voice, text] of [
      ["default-de", "Guten Morgen, wie geht es dir heute?"],
      ["default-it", "Buongiorno, come stai oggi?"],
      ["default-pt", "Bom dia, como você está hoje?"],
      ["alba", "Back in English, the first model loads again."],
    ] as const)
      out[voice] = (await w.speakOn(o.id, voice, text)).check.ok;
    return out;
  });
  expect(r).toEqual({
    "default-de": true,
    "default-it": true,
    "default-pt": true,
    alba: true,
  });
});
