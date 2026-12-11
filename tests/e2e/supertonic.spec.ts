// Real Supertonic 3 in a real browser (WASM). Needs the pinned files in .models/ (see
// scripts/fetch-models.ts); skipped where they are absent. The /models/ requests are answered
// from those files, so the test checks the engine, not the hosting.
import { existsSync } from "node:fs";
import { expect, test } from "@playwright/test";

const ROOT = ".models/supertonic-3";
const ORT = "node_modules/onnxruntime-web/dist";
const REV = "3cadd1ee6394adea1bd021217a0e650ede09a323";
test.skip(
  !existsSync(`${ROOT}/onnx/vocoder.onnx`),
  "model files not downloaded",
);
test.setTimeout(300_000);

const TEXT =
  "Hello from the test. Nothing in this sentence should ever leave the browser.";

test("speaks on WASM and no request carries the text", async ({ page }) => {
  const seen: { url: string; body: string | null; method: string }[] = [];
  page.on("request", (r) =>
    seen.push({ url: r.url(), body: r.postData(), method: r.method() }),
  );
  await page.route("**/models/**", (route) => {
    const path = new URL(route.request().url()).pathname.replace(
      "/models/",
      "",
    );
    const file = path.startsWith("runtime/ort-1.31.1/")
      ? `${ORT}/${path.split("/").pop()}`
      : `${ROOT}/${path.replace(`supertonic-3/${REV}/`, "")}`;
    if (!existsSync(file)) return route.fulfill({ status: 404 });
    const type = file.endsWith(".wasm")
      ? "application/wasm"
      : file.endsWith(".mjs")
        ? "text/javascript"
        : "application/octet-stream";
    return route.fulfill({ path: file, contentType: type });
  });
  await page.goto("/_dev/engine/");
  const r = await page.evaluate(
    (text) =>
      (
        window as unknown as {
          runSupertonic(o: unknown): Promise<Record<string, unknown>>;
        }
      ).runSupertonic({
        device: "wasm",
        text,
        settings: { steps: 3, speed: 1, language: "en" },
      }),
    TEXT,
  );
  console.log(JSON.stringify({ ...r, check: undefined }));
  expect(r["load"]).toMatchObject({ ok: true, device: "wasm" });
  expect(r["sampleRate"]).toBe(44100);
  expect((r["check"] as { ok: boolean }).ok).toBe(true);
  expect(r["audioSec"] as number).toBeGreaterThan(2);

  const origin = new URL(page.url()).origin;
  for (const q of seen) {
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
