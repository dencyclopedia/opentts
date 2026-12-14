// Step 16: product events reach the backend as counts only, and nothing the visitor typed leaves
// the browser with analytics on (docs/SEO.md §12, PLAN.md §9.4). The real eSpeak engine runs the tool.
import { existsSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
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

const TEXT = "Zebra quartz unique sentence for the privacy check.";

async function watch(page: Page) {
  const events: Record<string, string>[] = [];
  const others: {
    url: string;
    method: string;
    body: string | null;
    headers: string;
  }[] = [];
  await routeModels(page, server.port);
  await page.route("**/api/event", async (route) => {
    events.push(JSON.parse(route.request().postData() ?? "{}"));
    await route.fulfill({
      status: 202,
      contentType: "application/json",
      body: '{"ok":true}',
    });
  });
  page.on("request", (r) => {
    if (!r.url().includes("/api/event"))
      others.push({
        url: r.url(),
        method: r.method(),
        body: r.postData(),
        headers: JSON.stringify(r.headers()),
      });
  });
  return { events, others };
}

test("loading, generating and downloading send counts only, never the text", async ({
  page,
}) => {
  const { events, others } = await watch(page);
  await page.goto("/?voice=espeak-ng:en-us");
  await page.waitForLoadState("networkidle");
  await page.getByRole("textbox").first().fill(TEXT);
  await page.getByTestId("speak").click();
  await expect(page.getByTestId("tool")).toHaveAttribute("data-phase", "done", {
    timeout: 90_000,
  });
  await page.getByRole("button", { name: "WAV", exact: true }).click();

  await expect
    .poll(() => events.map((e) => e["name"]))
    .toContain("audio_generated");
  expect(events.map((e) => e["name"])).toContain("model_loaded");
  await expect.poll(() => events.map((e) => e["name"])).toContain("download");
  expect(events.find((e) => e["name"] === "download")).toEqual({
    name: "download",
    model: "",
    voice: "",
    detail: "wav",
  });
  const generated = events.find((e) => e["name"] === "audio_generated")!;
  expect(generated).toEqual({
    name: "audio_generated",
    model: "espeak-ng",
    voice: "en-us",
    detail: "xs",
  });
  expect(Object.keys(generated).sort()).toEqual([
    "detail",
    "model",
    "name",
    "voice",
  ]);

  // No request, in any part, carries the typed words; events and everything else stay on our origin.
  const origin = new URL(page.url()).origin;
  for (const body of events.map((e) => JSON.stringify(e)))
    expect(body).not.toMatch(/zebra|quartz|privacy check/i);
  for (const r of others)
    expect(decodeURIComponent(`${r.url} ${r.body ?? ""}`), r.url).not.toMatch(
      /zebra|quartz/i,
    );
  for (const r of others.filter(
    (x) =>
      !/^https:\/\/(www\.googletagmanager\.com|(www|region1)\.google-analytics\.com|analytics\.google\.com)\//.test(
        x.url,
      ),
  )) {
    const all = decodeURIComponent(`${r.url} ${r.body ?? ""} ${r.headers}`);
    expect(all, r.url).not.toMatch(/zebra|quartz/i);
    expect(
      r.url.startsWith(origin) ||
        r.url.startsWith("blob:") ||
        r.url.startsWith("data:") ||
        r.url.startsWith(`http://127.0.0.1:${server.port}`),
      r.url,
    ).toBe(true);
    expect(
      r.method === "GET" || r.method === "HEAD",
      `${r.method} ${r.url}`,
    ).toBe(true);
  }
});

test("Global Privacy Control switches events off", async ({ page }) => {
  const { events } = await watch(page);
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "globalPrivacyControl", { value: true }),
  );
  await page.goto("/?voice=espeak-ng:en-us");
  await page.waitForLoadState("networkidle");
  await page.getByRole("textbox").first().fill(TEXT);
  await page.getByTestId("speak").click();
  await expect(page.getByTestId("tool")).toHaveAttribute("data-phase", "done", {
    timeout: 90_000,
  });
  await page.waitForTimeout(500);
  expect(events).toEqual([]);
});
