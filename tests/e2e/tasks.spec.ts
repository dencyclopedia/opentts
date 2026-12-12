// The five task pages in a real browser with the real eSpeak NG engine (skipped without .models/).
import { existsSync, readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import {
  routeModels,
  startModelServer,
  type ModelServer,
} from "../helpers/model-files";

test.skip(!existsSync(".models/espeak-ng"), "eSpeak files not built");
test.setTimeout(180_000);
let server: ModelServer;
test.beforeAll(async () => void (server = await startModelServer()));
test.afterAll(() => server?.close());

/** No request may carry user text or files: only GETs and same-origin or blob URLs. */
function watch(page: Page, secrets: string[]) {
  const bad: string[] = [];
  page.on("request", (r) => {
    const origin = "http://localhost:4321";
    const u = r.url();
    if (!(
      u.startsWith(origin) ||
      u.startsWith("blob:") ||
      u.startsWith("data:")
    ))
      bad.push(`cross-origin ${u}`);
    if (!["GET", "HEAD"].includes(r.method())) bad.push(`${r.method()} ${u}`);
    for (const s of secrets)
      if (decodeURIComponent(u).includes(s) || (r.postData() ?? "").includes(s))
        bad.push(`leak ${u}`);
  });
  return bad;
}

async function pickEspeak(page: Page, label = "Voice") {
  const sel = page.getByLabel(label).first();
  // The voice list is built after the page's client code starts, which can lag under parallel load.
  await expect(sel.locator('optgroup[label="eSpeak NG"]')).toHaveCount(1, {
    timeout: 60_000,
  });
  const value = await sel.evaluate((el) => {
    const g = [...(el as HTMLSelectElement).querySelectorAll("optgroup")].find(
      (x) => x.label === "eSpeak NG",
    );
    return g?.querySelector("option")?.value ?? "";
  });
  expect(value).not.toBe("");
  await sel.selectOption(value);
}

test("robot voice: speaks, applies effects, downloads a WAV", async ({
  page,
}) => {
  const bad = watch(page, ["Greetings, human"]);
  await routeModels(page, server.port);
  await page.addInitScript(() => {
    const w = window as unknown as { __started: number };
    w.__started = 0;
    const orig = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...a) {
      w.__started++;
      return orig.apply(this, a);
    };
  });
  await page.goto("/robot-voice-generator/");
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Speak", exact: true }).click();
  // Speak speaks: playback starts by itself once the audio is ready (a phone needs the tap's audio unlock).
  await expect
    .poll(
      () =>
        page.evaluate(
          () => (window as unknown as { __started: number }).__started,
        ),
      { timeout: 60_000 },
    )
    .toBeGreaterThan(0);
  const play = page.getByRole("button", { name: "Play with effects" });
  await expect(play).toBeEnabled({ timeout: 60_000 });
  await page.getByLabel(/Ring modulation/).fill("120");
  const [dl] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Download WAV" }).click(),
  ]);
  const bytes = readFileSync((await dl.path())!);
  expect(bytes.subarray(0, 4).toString()).toBe("RIFF");
  expect(bytes.length).toBeGreaterThan(20_000);
  expect(bad).toEqual([]);
});

test("pronunciation: shows IPA for each accent and speaks", async ({
  page,
}) => {
  const bad = watch(page, ["hello"]);
  await routeModels(page, server.port);
  await page.goto("/pronunciation/");
  await page.waitForLoadState("networkidle");
  await page.getByLabel("Word or short phrase").fill("hello");
  await page.getByRole("button", { name: "Show pronunciation" }).click();
  await expect(page.getByText("/həlˈoʊ/")).toBeVisible({ timeout: 60_000 });
  await expect(page.getByText(/^\/həlˈəʊ\/$/)).toBeVisible();
  await page.getByRole("button", { name: "▶ Slow" }).first().click();
  await expect(page.getByRole("status")).not.toContainText("Error");
  expect(bad).toEqual([]);
});

test("audiobook: makes chapters, downloads an MP3, and remembers finished chapters", async ({
  page,
}) => {
  const text = `Chapter 1\n${"The first chapter is short but it has enough words to be read aloud. ".repeat(4)}\n\nChapter 2\n${"The second chapter says something else entirely, for the test. ".repeat(4)}`;
  const bad = watch(page, ["first chapter is short"]);
  await routeModels(page, server.port);
  await page.goto("/audiobook-maker/");
  await page.waitForLoadState("networkidle");
  const load = async () => {
    await page.getByLabel("Text to turn into an audiobook").fill(text);
    await page.getByRole("button", { name: "Use this text" }).click();
    await pickEspeak(page);
  };
  await load();
  await page.getByRole("button", { name: "Make the audiobook" }).click();
  await expect(page.getByText(/2 of 2 chapters done/)).toBeVisible({
    timeout: 120_000,
  });
  const [dl] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Download MP3" }).first().click(),
  ]);
  const mp3 = readFileSync((await dl.path())!);
  expect(mp3.length).toBeGreaterThan(5_000);
  expect(mp3[0] === 0xff || mp3.subarray(0, 3).toString() === "ID3").toBe(true);
  // Resumable: a reload finds the chapters again.
  await page.reload();
  // Typing before the island hydrates is lost, so wait for the page to settle first.
  await page.waitForLoadState("networkidle");
  await load();
  await expect(page.getByText(/2 of 2 chapters done/)).toBeVisible({
    timeout: 15_000,
  });
  expect(bad).toEqual([]);
});

test("voice-over: generates two lines and exports SRT timing", async ({
  page,
}) => {
  const bad = watch(page, ["Welcome to the show"]);
  await routeModels(page, server.port);
  await page.goto("/voice-over-generator/");
  await page.waitForLoadState("networkidle");
  for (const sel of await page.getByLabel("Voice for this line").all()) {
    const value = await sel.evaluate((el) => {
      const g = [
        ...(el as HTMLSelectElement).querySelectorAll("optgroup"),
      ].find((x) => x.label === "eSpeak NG");
      return g?.querySelector("option")?.value ?? "";
    });
    await sel.selectOption(value);
  }
  await page.getByRole("button", { name: "Generate" }).click();
  await expect(page.getByRole("status")).toHaveText("Done.", {
    timeout: 120_000,
  });
  const [dl] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Download timing (SRT)" }).click(),
  ]);
  const srt = readFileSync((await dl.path())!, "utf8");
  expect(srt).toContain("Welcome to the show.");
  expect(srt).toMatch(/00:00:00,000 --> 00:00:0\d,\d{3}/);
  expect(srt).toContain("2\n");
  expect(bad).toEqual([]);
});

function pdf(pages: string[][]): Buffer {
  // A minimal PDF; pdf.js rebuilds the cross-reference table when it is missing or wrong.
  const objs: string[] = [];
  const kids: string[] = [];
  objs.push("<< /Type /Catalog /Pages 2 0 R >>");
  objs.push("PAGES");
  objs.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
  pages.forEach((lines, i) => {
    const stream = `BT /F1 12 Tf ${lines.map((l, j) => `1 0 0 1 72 ${l.startsWith("#") ? 40 : l.startsWith("H:") ? 760 : 700 - j * 16} Tm (${l.replace(/^(#|H:)/, "")}) Tj`).join(" ")} ET`;
    objs.push(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
    objs.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents ${4 + i * 2} 0 R >>`,
    );
    kids.push(`${5 + i * 2} 0 R`);
  });
  objs[1] = `<< /Type /Pages /Kids [${kids.join(" ")}] /Count ${pages.length} >>`;
  let out = "%PDF-1.4\n";
  objs.forEach((o, i) => (out += `${i + 1} 0 obj\n${o}\nendobj\n`));
  out += `trailer\n<< /Root 1 0 R /Size ${objs.length + 1} >>\n%%EOF\n`;
  return Buffer.from(out, "latin1");
}

test("read PDF aloud: extracts text without headers and footers, fills the tool, keeps the file local", async ({
  page,
}) => {
  const bad = watch(page, ["Annual Report", "Body line of page"]);
  await routeModels(page, server.port);
  await page.goto("/read-pdf-aloud/");
  await page.waitForLoadState("networkidle");
  const pages = [1, 2, 3, 4].map((n) => [
    `H:Annual Report 2025`,
    `Body line of page ${n} says something useful.`,
    `Second body line ${n} continues here.`,
    `#${n}`,
  ]);
  await page.locator('input[type="file"]').setInputFiles({
    name: "test.pdf",
    mimeType: "application/pdf",
    buffer: pdf(pages),
  });
  await expect(page.getByText(/4 pages/)).toBeVisible({ timeout: 30_000 });
  const box = page.getByLabel("Text to speak");
  await expect(box).toHaveValue(/Body line of page 1 says something useful/);
  await expect(box).not.toHaveValue(/Annual Report/);
  await page.getByLabel(/Skip headers/).uncheck();
  await expect(box).toHaveValue(/Annual Report/);
  expect(bad).toEqual([]);
});
