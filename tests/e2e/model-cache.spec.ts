// A model downloaded on one page counts as downloaded on every other page of the site: no
// first-use line again (the cache is keyed by the address the engine fetched).
import { existsSync } from "node:fs";
import { expect, test } from "@playwright/test";
import {
  routeModels,
  startModelServer,
  type ModelServer,
} from "../helpers/model-files";

test.skip(!existsSync(".models/kitten-tts-2-nano"), "Kitten files not built");
test.setTimeout(240_000);
let server: ModelServer;
test.beforeAll(async () => void (server = await startModelServer()));
test.afterAll(() => server?.close());

test("a voice downloads its own language only, and the note names each size", async ({
  page,
}) => {
  const files: string[] = [];
  page
    .context()
    .on("request", (r) => files.push(r.url().split("/").slice(-1)[0]!));
  await routeModels(page, server.port);
  await page.goto("/?voice=kitten-tts-2-nano:de-anna");
  await page.waitForLoadState("networkidle");
  await expect(page.getByTestId("first-use-note")).toContainText("19 MB");
  await page.getByRole("textbox").first().fill("Guten Morgen.");
  await page.getByTestId("speak").click();
  await expect(page.getByTestId("tool")).toHaveAttribute("data-phase", "done", {
    timeout: 200_000,
  });
  expect(files).toContain("kitten_tts_2_nano_de.onnx");
  expect(files).not.toContain("kitten_tts_2_nano_en.onnx");
  await expect(page.getByTestId("first-use-note")).toHaveCount(0);
  // Another language of the same model is a download of its own.
  await page.goto("/?voice=kitten-tts-2-nano:en-eleanor");
  await expect(page.getByTestId("first-use-note")).toBeVisible();
});

test("after downloading on the home page, other pages do not ask again", async ({
  page,
}) => {
  await routeModels(page, server.port);
  await page.goto("/?voice=kitten-tts-2-nano:en-eleanor");
  await page.waitForLoadState("networkidle");
  await expect(page.getByTestId("first-use-note")).toBeVisible();
  await page.getByRole("textbox").first().fill("Cache check.");
  await page.getByTestId("speak").click();
  await expect(page.getByTestId("tool")).toHaveAttribute("data-phase", "done", {
    timeout: 200_000,
  });
  for (const path of [
    "/?voice=kitten-tts-2-nano:en-eleanor",
    "/models/kittentts/",
    "/de/?voice=kitten-tts-2-nano:en-eleanor",
  ]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    await expect(page.getByTestId("tool")).toBeVisible();
    await expect(page.getByTestId("first-use-note"), path).toHaveCount(0);
  }
});
