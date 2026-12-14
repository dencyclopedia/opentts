import { existsSync } from "node:fs";
import { expect, test } from "@playwright/test";
import {
  routeModels,
  startModelServer,
  type ModelServer,
} from "../helpers/model-files";

test.skip(!existsSync(".models/espeak-ng"), "eSpeak files not built");
test.setTimeout(120_000);
let server: ModelServer;
test.beforeAll(async () => void (server = await startModelServer()));
test.afterAll(() => server?.close());

for (const [voice, text] of [
  [
    "en-us",
    "Hello from the robot voice test. Nothing in this sentence leaves the browser.",
  ],
  ["de", "Hallo, das ist ein kurzer Test."],
] as const) {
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
      { engine: "espeak", device: "wasm", voice, text, settings: {} },
    );
    console.log(voice, JSON.stringify({ ...r, check: undefined }));
    expect(r["load"]).toMatchObject({ ok: true, device: "wasm" });
    expect(r["sampleRate"]).toBe(22050);
    expect(r["audioSec"] as number).toBeGreaterThan(1);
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
