// Real Kokoro in a real browser (WASM). Needs the pinned files in .models/ (see
// scripts/fetch-models.ts); skipped where they are absent.
import { existsSync } from "node:fs";
import { expect, test } from "@playwright/test";
import {
  routeModels,
  startModelServer,
  type ModelServer,
} from "../helpers/model-files";

test.skip(
  !existsSync(".models/kokoro-82m/onnx/model_quantized.onnx"),
  "model files not downloaded",
);
test.setTimeout(300_000);

const TEXT =
  "Hello from the test. Nothing in this sentence should ever leave the browser.";
let server: ModelServer;
test.beforeAll(async () => void (server = await startModelServer()));
test.afterAll(() => server?.close());

test("speaks on WASM (int8) and no request carries the text", async ({
  page,
}) => {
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
        engine: "kokoro",
        device: "wasm",
        text,
        voice: "af_heart",
        settings: { speed: 1 },
      }),
    TEXT,
  );
  console.log(JSON.stringify({ ...r, check: undefined }));
  expect(r["load"]).toMatchObject({ ok: true, device: "wasm" });
  expect(r["sampleRate"]).toBe(24000);
  expect((r["check"] as { ok: boolean }).ok, JSON.stringify(r["check"])).toBe(
    true,
  );
  expect(r["audioSec"] as number).toBeGreaterThan(2);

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
