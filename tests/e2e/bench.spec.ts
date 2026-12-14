// The "How fast is my device?" benchmark on /arena/: runs a real model in the browser, shows the
// timing, and sends nothing but GET requests (no upload of any kind).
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

test("device benchmark runs locally and uploads nothing", async ({ page }) => {
  const seen: { method: string; url: string; body: string | null }[] = [];
  page.on("request", (r) =>
    seen.push({ method: r.method(), url: r.url(), body: r.postData() }),
  );
  await routeModels(page, server.port);
  await page.goto("/arena/#bench");
  const sec = page.locator("#bench");
  await expect(sec.getByRole("heading", { level: 2 })).toHaveText(
    "How fast is my device?",
  );
  // Wait for the island to hydrate, or clicks land on markup React then replaces.
  await page.waitForFunction(
    () => !document.querySelector("#bench astro-island[ssr]"),
  );
  const boxes = sec.locator("input[type=checkbox]");
  for (let i = 0; i < (await boxes.count()); i++) {
    const label = (await boxes.nth(i).locator("xpath=..").innerText()).trim();
    const keep = label.startsWith("eSpeak");
    if ((await boxes.nth(i).isChecked()) !== keep) await boxes.nth(i).click();
  }
  await sec.getByRole("button", { name: "Test my device" }).click();
  await expect(sec.locator("tbody tr")).toHaveCount(1);
  await expect(sec.locator("tbody td").first()).toContainText("s to read", {
    timeout: 90_000,
  });
  const origin = new URL(page.url()).origin;
  const modelOrigin = `http://127.0.0.1:${server.port}`;
  for (const q of seen.filter(
    (x) =>
      !/^https:\/\/(www\.googletagmanager\.com|(www|region1)\.google-analytics\.com|analytics\.google\.com)\//.test(
        x.url,
      ),
  )) {
    if (q.url.startsWith("blob:") || q.url.startsWith("data:")) continue;
    expect(q.method === "GET" || q.method === "HEAD").toBe(true);
    expect(q.body).toBeNull();
    expect(q.url.startsWith(origin) || q.url.startsWith(modelOrigin)).toBe(
      true,
    );
  }
});
