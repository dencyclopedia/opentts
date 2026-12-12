// A long text in a real browser: no 10,000-character cap, audio kept in this device's storage while it
// is generated, a progress readout, a download that reads it back, and a run that can be resumed
// after a reload. The fake engine stands in for a real voice.
import { expect, test, type Page } from "@playwright/test";

const SENTENCE =
  "The lighthouse keeper climbed the last step and watched the fog roll out to sea. ";
const LONG = SENTENCE.repeat(500); // about 40,000 characters

async function open(page: Page, chunkDelayMs = 8) {
  const q = new URLSearchParams();
  q.set("fake", JSON.stringify({ downloadMs: 50, chunkDelayMs }));
  await page.goto(`/_dev/tool/?${q}`);
  await expect(page.getByTestId("tool")).toBeVisible();
  await page.getByLabel("Text to speak").fill(LONG);
}

const dbNames = (page: Page) =>
  page.evaluate(async () =>
    (await indexedDB.databases()).map((d) => d.name ?? ""),
  );

test.use({ viewport: { width: 1366, height: 900 } });
test.setTimeout(120_000);

test("a 40,000-character text is accepted whole, shows an estimate and progress, and downloads a WAV from storage", async ({
  page,
}) => {
  await open(page);
  await expect(page.getByTestId("char-count")).toHaveText(
    LONG.length.toLocaleString("en"),
  );
  await page.getByTestId("speak").click();
  await expect(page.getByTestId("long-note")).toContainText("A long text");
  await expect(page.getByTestId("gen-progress")).toBeVisible();
  await expect(page.getByTestId("gen-progress")).toContainText("Generated");
  // Generation finishes long before the audio would finish playing.
  await expect(page.getByTestId("gen-progress")).toBeHidden({
    timeout: 90_000,
  });
  expect(await dbNames(page)).toContain("tts-audio");

  const wav = page.getByRole("button", { name: "WAV", exact: true });
  await expect(wav).toBeEnabled(); // saved while it is still playing
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    wav.click(),
  ]);
  const path = await file.path();
  const { readFileSync, statSync } = await import("node:fs");
  const head = readFileSync(path).subarray(0, 12);
  expect(head.subarray(0, 4).toString("latin1")).toBe("RIFF");
  expect(head.subarray(8, 12).toString("latin1")).toBe("WAVE");
  // Minutes of audio: far more than the old cap could have produced.
  expect(statSync(path).size).toBeGreaterThan(5_000_000);
});

test("a run that was cut short is offered again after a reload and can be deleted", async ({
  page,
}) => {
  await open(page, 40);
  await page.getByTestId("speak").click();
  await expect(page.getByTestId("gen-progress")).toContainText("Generated");
  await expect
    .poll(async () =>
      page.evaluate(
        () =>
          new Promise<number>((resolve) => {
            const r = indexedDB.open("tts-audio");
            r.onsuccess = () => {
              const t = r.result.transaction("meta", "readonly");
              const c = t.objectStore("meta").count();
              c.onsuccess = () => resolve(c.result);
            };
          }),
      ),
    )
    .toBeGreaterThan(5);
  await page.getByTestId("stop").click();
  await page.reload();
  await expect(page.getByTestId("tool")).toBeVisible();
  const resume = page.getByTestId("resume");
  await expect(resume).toContainText("A long run is still on this device");
  await expect(resume).toContainText("characters were spoken");
  await page.getByTestId("resume-discard").click();
  await expect(resume).toBeHidden();
  await page.reload();
  await expect(page.getByTestId("tool")).toBeVisible();
  await expect(page.getByTestId("resume")).toBeHidden();
});
