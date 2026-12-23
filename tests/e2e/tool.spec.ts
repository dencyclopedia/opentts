import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { gzipSync } from "node:zlib";

interface Fake {
  downloadMs?: number;
  chunkDelayMs?: number;
  modelBytes?: number;
  failLoad?: string;
  failSpeakAfter?: number;
  webgpu?: boolean;
}

async function open(page: Page, fake: Fake = {}, extra = "") {
  const q = new URLSearchParams();
  q.set("fake", JSON.stringify({ downloadMs: 300, chunkDelayMs: 20, ...fake }));
  q.set("text", "Hello there. This is a short test.");
  await page.goto(`/_dev/tool/?${q}${extra}`);
  await expect(page.getByTestId("tool")).toBeVisible();
}
const speak = (page: Page) => page.getByTestId("speak");
const status = (page: Page) => page.getByTestId("status");

async function axe(page: Page) {
  const r = await new AxeBuilder({ page })
    .include("[data-testid=tool]")
    .analyze();
  expect(
    r.violations.map(
      (v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`,
    ),
  ).toEqual([]);
}

test.use({ viewport: { width: 1366, height: 900 } });

test.describe("tool states", () => {
  test("idle, model not cached: one line says how much the first run downloads", async ({
    page,
  }) => {
    await open(page, { modelBytes: 40_000_000 });
    const note = page.getByTestId("first-use-note");
    await expect(note).toHaveText(
      "The first time, this voice downloads about 40 MB. After that it starts from your device.",
    );
    await expect(speak(page)).toHaveText("Speak");
    await axe(page);
  });

  test("download, prepare, play, done: a progress line without sizes, then measured speed and enabled downloads", async ({
    page,
  }) => {
    await open(page, { downloadMs: 1500, modelBytes: 40_000_000 });
    await speak(page).click();
    await expect(page.getByTestId("progress")).toBeVisible();
    await expect(page.getByTestId("progress")).toContainText(
      "Getting the voice ready for the first time",
    );
    await expect(page.getByTestId("progress")).not.toContainText(
      /MB|download/i,
    );
    await expect(
      page.getByRole("progressbar", { name: "Getting the voice ready" }),
    ).toBeVisible();
    await axe(page);
    await expect(page.getByRole("button", { name: "Cancel" })).toBeVisible();
    await expect(page.getByTestId("live")).toContainText(
      /Getting the voice ready|Loading the voice|Playing|Making the first/,
    );
    await expect(speak(page)).toHaveText(/Pause|Play/, { timeout: 8000 });
    await expect(page.getByRole("button", { name: "WAV" })).toBeDisabled(); // not while playing
    await expect(status(page)).toContainText(
      /Generated [\d.]+ s of audio in [\d.]+ s \((WebGPU|processor)\)/,
      { timeout: 15_000 },
    );
    await expect(page.getByRole("button", { name: "WAV" })).toBeEnabled();
    await expect(page.getByRole("button", { name: "MP3" })).toBeEnabled();
    await expect(speak(page)).toHaveText("Speak again");
    await axe(page);
  });

  test("idle, model cached: no download card, plain Speak; works after a reload", async ({
    page,
  }) => {
    await open(page, { downloadMs: 100 });
    await speak(page).click();
    await expect(status(page)).toContainText("Generated", { timeout: 15_000 });
    await page.reload();
    await expect(page.getByTestId("tool")).toBeVisible();
    await expect(page.getByTestId("first-use-note")).toHaveCount(0);
    await expect(speak(page)).toHaveText("Speak");
  });

  test("cancel during the download returns to idle with no error and the model still not cached", async ({
    page,
  }) => {
    await open(page, { downloadMs: 10_000 });
    await speak(page).click();
    await expect(page.getByTestId("progress")).toBeVisible();
    await page.getByRole("button", { name: "Cancel" }).click();
    await expect(page.getByTestId("progress")).toHaveCount(0);
    await expect(page.getByTestId("error")).toHaveCount(0);
    await expect(page.getByTestId("first-use-note")).toBeVisible();
    await expect(speak(page)).toBeEnabled();
  });

  test("playing: pause, play, stop; stopped audio stays downloadable", async ({
    page,
  }) => {
    const long =
      Array.from(
        { length: 8 },
        (_, i) =>
          `Sentence number ${i + 1} is long enough to be a chunk of its own`,
      ).join(". ") + ".";
    await open(
      page,
      { downloadMs: 50, chunkDelayMs: 100 },
      `&x=${long.length}`,
    );
    await page.getByLabel("Text to speak").fill(long);
    await speak(page).click();
    await expect(speak(page)).toHaveText("Pause", { timeout: 8000 });
    await expect(status(page)).toContainText(/Playing/);
    await speak(page).click();
    await expect(speak(page)).toHaveText("Play");
    await expect(status(page)).toHaveText(/Paused/);
    await axe(page);
    await speak(page).click();
    await expect(speak(page)).toHaveText("Pause");
    await page.getByTestId("stop").click();
    await expect(page.getByRole("button", { name: "WAV" })).toBeEnabled();
  });

  test("error while speaking: message, code, Try again", async ({ page }) => {
    await open(page, { downloadMs: 50, failSpeakAfter: 0 });
    await speak(page).click();
    const err = page.getByTestId("error");
    await expect(err).toContainText("Something went wrong");
    await expect(err).toContainText("E-SPEAK");
    await expect(err.getByRole("button", { name: "Try again" })).toBeVisible();
    await expect(
      err.getByRole("button", { name: "Use another voice" }),
    ).toBeVisible();
    await axe(page);
  });

  test("download failure and out-of-memory have their own messages and actions", async ({
    page,
  }) => {
    await open(page, { failLoad: "download-failed" });
    await speak(page).click();
    await expect(page.getByTestId("error")).toContainText(
      "The download did not finish",
    );
    await open(page, { failLoad: "out-of-memory" });
    await speak(page).click();
    const err = page.getByTestId("error");
    await expect(err).toContainText("Not enough memory or storage");
    await err.getByRole("button", { name: "Free up space" }).click();
    await expect(
      page.getByRole("dialog", { name: "Downloaded voices" }),
    ).toBeVisible();
    await axe(page);
  });

  test("GPU self-check fails: toast, switch to the processor, still plays", async ({
    page,
  }) => {
    await open(page, {
      failLoad: "gpu-selfcheck-failed",
      downloadMs: 100,
      webgpu: true,
    });
    await speak(page).click();
    await expect(
      page.getByText(
        /graphics card produced noise with this model, switched to the processor/,
      ),
    ).toBeVisible();
    await expect(status(page)).toContainText("processor", { timeout: 15_000 });
  });

  test("offline without the model: clear message; offline with it cached: works and shows the badge", async ({
    page,
    context,
  }) => {
    await open(page, { downloadMs: 100 });
    await context.setOffline(true);
    await speak(page).click();
    await expect(page.getByTestId("error")).toContainText(
      "Connect to download this voice once",
    );
    await axe(page);
    await context.setOffline(false);
    await expect(page.getByTestId("error")).toHaveCount(0); // coming back online clears it
    await speak(page).click();
    await expect(status(page)).toContainText("Generated", { timeout: 15_000 });
    await context.setOffline(true);
    await expect(page.getByText("Offline", { exact: true })).toBeVisible();
    await speak(page).click();
    await expect(status(page)).toContainText("Generated", { timeout: 15_000 });
    await context.setOffline(false);
  });

  test("CPU fallback by choice: 'Use the processor' in More", async ({
    page,
  }) => {
    await open(page, { downloadMs: 100 });
    await page.getByRole("button", { name: /^More/ }).click();
    await page
      .getByLabel("Use the processor instead of the graphics card")
      .check();
    await speak(page).click();
    await expect(status(page)).toContainText("processor", { timeout: 15_000 });
  });
});

test.describe("tool controls", () => {
  test("character counter has no limit: a text far above the old 10,000 is kept whole", async ({
    page,
  }) => {
    await open(page);
    await expect(page.getByTestId("char-count")).toHaveText("34");
    await page.getByLabel("Text to speak").fill("x".repeat(120_000));
    await expect(page.getByTestId("char-count")).toHaveText("120,000");
    await expect(page.getByLabel("Text to speak")).toHaveValue(
      "x".repeat(120_000),
    );
  });

  test("speak without text reads the first example", async ({ page }) => {
    await open(page);
    await page.getByLabel("Text to speak").fill("   ");
    await expect(speak(page)).toBeEnabled();
    await speak(page).click();
    await expect(page.getByLabel("Text to speak")).not.toHaveValue("   ");
  });

  test("More panel: model settings, reset, general options, downloaded voices manager", async ({
    page,
  }) => {
    await open(page, { downloadMs: 100 });
    const more = page.getByRole("button", { name: /^More/ });
    await expect(more).toHaveAttribute("aria-expanded", "false");
    await more.click();
    await expect(more).toHaveAttribute("aria-expanded", "true");
    await expect(
      page.getByRole("region", { name: "More settings" }),
    ).toBeVisible();
    await page.getByLabel("Download format").selectOption("wav");
    await expect(page.getByLabel("Pause between sentences")).toBeVisible();
    await axe(page);
    await speak(page).click();
    await expect(status(page)).toContainText("Generated", { timeout: 15_000 });
    await page.getByRole("button", { name: "Downloaded voices" }).click();
    const dlg = page.getByRole("dialog", { name: "Downloaded voices" });
    await expect(dlg.getByText("Fake engine (dev)")).toBeVisible();
    await dlg.getByRole("button", { name: "Delete Fake engine (dev)" }).click();
    await expect(dlg.getByText("Nothing is downloaded.")).toBeVisible();
    await axe(page);
    await page.keyboard.press("Escape");
    await expect(speak(page)).toHaveText("Speak again");
  });

  test("speed setting is remembered across reloads", async ({ page }) => {
    await open(page);
    const speed = page.getByRole("slider", { name: "Speed" });
    await speed.focus();
    await page.keyboard.press("End");
    await expect(speed).toHaveValue("2");
    await page.reload();
    await expect(page.getByRole("slider", { name: "Speed" })).toHaveValue("2");
  });

  test("downloads: WAV file has a RIFF header and a sensible name", async ({
    page,
  }) => {
    await open(page, { downloadMs: 50 });
    await speak(page).click();
    await expect(status(page)).toContainText("Generated", { timeout: 15_000 });
    const [dl] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "WAV" }).click(),
    ]);
    expect(dl.suggestedFilename()).toBe("fake-fake-a.wav");
    const path = await dl.path();
    const { readFileSync } = await import("node:fs");
    expect(readFileSync(path).subarray(0, 4).toString()).toBe("RIFF");
  });

  test("downloads: MP3 is encoded in the browser (lazy-loaded encoder)", async ({
    page,
  }) => {
    await open(page, { downloadMs: 50 });
    await speak(page).click();
    await expect(status(page)).toContainText("Generated", { timeout: 15_000 });
    const [dl] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "MP3" }).click(),
    ]);
    expect(dl.suggestedFilename()).toBe("fake-fake-a.mp3");
    const { readFileSync } = await import("node:fs");
    const bytes = readFileSync(await dl.path());
    expect(bytes.length).toBeGreaterThan(1000);
    // MP3 starts with an ID3 tag or an MPEG frame sync (0xFF 0xEx).
    expect(
      bytes.subarray(0, 3).toString() === "ID3" ||
        (bytes[0] === 0xff && (bytes[1]! & 0xe0) === 0xe0),
    ).toBe(true);
  });
});

test.describe("voice picker", () => {
  test("opens from the chip, searches, selects, and remembers recent voices", async ({
    page,
  }) => {
    await open(page);
    await page.getByTestId("voice-chip").click();
    const dlg = page.getByRole("dialog", { name: "Choose a voice" });
    await expect(dlg).toBeVisible();
    await expect(dlg.getByRole("button", { name: /Aria/ })).toBeVisible();
    await dlg.getByLabel("Search voices").fill("bram");
    await expect(dlg.getByRole("button", { name: /Cleo/ })).toHaveCount(0);
    await axe(page);
    await dlg.getByRole("button", { name: /Bram/ }).click();
    await expect(page.getByTestId("voice-chip")).toContainText("Bram");
    await page.getByTestId("voice-chip").click();
    await expect(
      dlg.getByRole("region", { name: "Recently used" }),
    ).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("voice-chip")).toBeFocused();
  });

  test("?voice= selects a voice; filters and an empty result explain themselves", async ({
    page,
  }) => {
    await open(page, {}, "&voice=fake:fake-c");
    await expect(page.getByTestId("voice-chip")).toContainText("Cleo");
    await page.getByTestId("voice-chip").click();
    const dlg = page.getByRole("dialog", { name: "Choose a voice" });
    await dlg.getByLabel("Search voices").fill("zzz");
    await expect(dlg.getByText("No voice matches")).toBeVisible();
    await dlg.getByLabel("Search voices").fill("");
    await dlg.getByRole("button", { name: "Small download" }).click(); // 40 MB fake model qualifies
    await expect(dlg.getByRole("button", { name: /Aria/ })).toBeVisible();
    await expect(
      dlg.getByRole("button", { name: "Small download" }),
    ).toHaveAttribute("aria-pressed", "true");
  });
});

test.describe("keyboard", () => {
  test("Ctrl+Enter speaks, Space pauses outside the text box, ? opens the shortcut list", async ({
    page,
  }) => {
    const long =
      Array.from(
        { length: 8 },
        (_, i) =>
          `Sentence number ${i + 1} is long enough to be a chunk of its own`,
      ).join(". ") + ".";
    await open(page, { downloadMs: 50, chunkDelayMs: 100 });
    const ta = page.getByLabel("Text to speak");
    await ta.fill(long);
    await ta.press("Control+Enter");
    await expect(speak(page)).toHaveText("Pause", { timeout: 8000 });
    await page
      .locator("h1, body")
      .first()
      .click({ position: { x: 5, y: 5 } });
    await page.keyboard.press("Space");
    await expect(speak(page)).toHaveText("Play");
    await page.keyboard.press("?");
    await expect(
      page.getByRole("dialog", { name: "Keyboard shortcuts" }),
    ).toBeVisible();
  });
});

test.describe("mobile", () => {
  test.use({ viewport: { width: 390, height: 800 } });

  test("sticky mini-player appears only while generating or playing", async ({
    page,
  }) => {
    const long =
      Array.from(
        { length: 8 },
        (_, i) =>
          `Sentence number ${i + 1} is long enough to be a chunk of its own`,
      ).join(". ") + ".";
    await open(page, { downloadMs: 50, chunkDelayMs: 100 });
    await page.getByLabel("Text to speak").fill(long);
    await expect(page.getByTestId("miniplayer")).toBeHidden();
    await speak(page).click();
    const mini = page.getByTestId("miniplayer");
    await expect(mini).toBeVisible();
    await expect(
      mini.getByRole("button", { name: /Pause|Play/ }),
    ).toBeVisible();
    await mini.getByRole("button", { name: "Stop" }).click();
    await expect(mini).toBeHidden();
  });

  test("the picker is a sheet and the layout does not scroll sideways", async ({
    page,
  }) => {
    await open(page);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    await page.getByTestId("voice-chip").click();
    await expect(
      page.getByRole("dialog", { name: "Choose a voice" }),
    ).toBeVisible();
    await axe(page);
  });
});

test("the island's JavaScript is under 200 KB gzipped before any engine loads", async ({
  page,
}) => {
  let total = 0;
  const seen: string[] = [];
  page.on("response", async (r) => {
    // Our own JavaScript only: the analytics tag comes from a third party and loads after the page.
    if (
      r.request().resourceType() === "script" &&
      !/googletagmanager|google-analytics/.test(r.url())
    ) {
      const body = await r.body().catch(() => null);
      if (!body) return;
      const size = gzipSync(body).length;
      total += size;
      seen.push(r.url());
    }
  });
  await open(page);
  await page.waitForLoadState("networkidle");
  expect(seen.length).toBeGreaterThan(0);
  expect(seen.some((u) => u.includes("worker"))).toBe(false);
  expect(total).toBeLessThan(200 * 1024);
});

test("a language page opens a Supertonic voice in that language without saving it", async ({
  page,
}) => {
  await page.goto("/japanese-text-to-speech/");
  await expect(page.getByTestId("voice-chip")).toContainText("Supertonic");
  await expect(page.getByTestId("voice-chip")).toContainText("Japanese");
  const stored = await page.evaluate(() =>
    Object.entries(localStorage)
      .filter(([k]) => k.includes("supertonic"))
      .map(([, v]) => v)
      .join(" "),
  );
  expect(stored).not.toContain('"ja"');
});

test.describe("phone layout of the top row", () => {
  test.use({ viewport: { width: 390, height: 844 } });
  for (const path of ["/", "/japanese-text-to-speech/", "/de/"])
    test(`${path}: speed, language and More do not overlap`, async ({
      page,
    }) => {
      await page.goto(path);
      await expect(page.getByTestId("first-use-note")).toBeVisible();
      const boxes = await page
        .locator(
          ".tool__top input[type=range], .tool__top select, .tool__top > .btn-ghost",
        )
        .evaluateAll((els) =>
          els
            .map((e) => e.getBoundingClientRect())
            .map((r) => [r.left, r.right] as const)
            .sort((a, b) => a[0] - b[0]),
        );
      expect(boxes.length).toBeGreaterThanOrEqual(2);
      for (let i = 1; i < boxes.length; i++)
        expect(boxes[i]![0]).toBeGreaterThanOrEqual(boxes[i - 1]![1]);
      expect(boxes.at(-1)![1]).toBeLessThanOrEqual(390);
    });
});
