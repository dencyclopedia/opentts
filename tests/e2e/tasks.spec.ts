// The five task pages in a real browser with the real eSpeak NG engine (skipped without .models/).
import { existsSync, readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { strToU8, zipSync } from "fflate";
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
    // The page-view tag (Google Tag Manager and its measurement hosts) is the one allowed third party; it
    // still may not carry any user text (checked below).
    const tag =
      /^https:\/\/(www\.googletagmanager\.com|(www|region1)\.google-analytics\.com|analytics\.google\.com)\//.test(
        u,
      );
    if (!tag) {
      if (!(
        u.startsWith(origin) ||
        u.startsWith("blob:") ||
        u.startsWith("data:")
      ))
        bad.push(`cross-origin ${u}`);
      if (!["GET", "HEAD"].includes(r.method())) bad.push(`${r.method()} ${u}`);
    }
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

test("audiobook: reads an EPUB file in spine order, skips the cover and makes an MP3", async ({
  page,
}) => {
  const para = (t: string) => `<p>${(t + " ").repeat(12)}</p>`;
  const epub = zipSync({
    mimetype: strToU8("application/epub+zip"),
    "META-INF/container.xml": strToU8(
      `<?xml version="1.0"?><container><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>`,
    ),
    "OEBPS/content.opf": strToU8(
      `<package><metadata><dc:title>The Test Book</dc:title></metadata><manifest>
        <item id="cover" href="cover.xhtml" media-type="application/xhtml+xml"/>
        <item id="c1" href="one.xhtml" media-type="application/xhtml+xml"/>
        <item id="c2" href="two.xhtml" media-type="application/xhtml+xml"/>
      </manifest><spine><itemref idref="cover"/><itemref idref="c1"/><itemref idref="c2"/></spine></package>`,
    ),
    "OEBPS/cover.xhtml": strToU8("<html><body><h1>Cover</h1></body></html>"),
    "OEBPS/one.xhtml": strToU8(
      `<html><body><h1>The Harbour</h1>${para("The boats came in with the tide and the gulls followed them home.")}</body></html>`,
    ),
    "OEBPS/two.xhtml": strToU8(
      `<html><body><h1>The Hill</h1>${para("A narrow path climbed the hill past the old mill and the quiet farm.")}</body></html>`,
    ),
  });
  const bad = watch(page, ["boats came in with the tide"]);
  await routeModels(page, server.port);
  await page.goto("/audiobook-maker/");
  await page.waitForLoadState("networkidle");
  await page.locator('input[type="file"]').setInputFiles({
    name: "book.epub",
    mimeType: "application/epub+zip",
    buffer: Buffer.from(epub),
  });
  await expect(
    page.getByRole("heading", { name: "The Test Book" }),
  ).toBeVisible();
  await expect(page.getByText("The Harbour").first()).toBeVisible();
  await expect(page.getByText("The Hill").first()).toBeVisible();
  await expect(page.getByText("Cover", { exact: true })).toHaveCount(0);
  await pickEspeak(page);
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
  expect(bad).toEqual([]);
});

test("audiobook: works with other engines too (Piper and Kokoro, real voices)", async ({
  page,
}) => {
  test.setTimeout(300_000);
  test.skip(
    !existsSync(".models/piper") || !existsSync(".models/kokoro-82m"),
    "model files not downloaded",
  );
  const text = `Chapter 1\n${"The boats came in with the tide and the gulls followed them home. ".repeat(3)}`;
  await routeModels(page, server.port);
  await page.goto("/audiobook-maker/");
  await page.waitForLoadState("networkidle");
  for (const [group] of [["Piper"], ["Kokoro"]] as const) {
    await page.getByLabel("Text to turn into an audiobook").fill(text);
    await page.getByRole("button", { name: "Use this text" }).click();
    const sel = page.getByLabel("Voice").first();
    await expect(sel.locator("optgroup")).not.toHaveCount(0, {
      timeout: 60_000,
    });
    const value = await sel.evaluate((el, g) => {
      const grp = [
        ...(el as HTMLSelectElement).querySelectorAll("optgroup"),
      ].find((x) => x.label.toLowerCase().includes(g));
      const opt = [...(grp?.querySelectorAll("option") ?? [])].find((o) =>
        /ljspeech|alloy/i.test(o.value + o.textContent),
      );
      return opt?.value ?? "";
    }, group.toLowerCase());
    expect(value, `${group} voice in the list`).not.toBe("");
    await sel.selectOption(value);
    await page.getByRole("button", { name: "Make the audiobook" }).click();
    await expect(page.getByText(/1 of 1 chapters? done/)).toBeVisible({
      timeout: 240_000,
    });
    const [dl] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "Download MP3" }).first().click(),
    ]);
    expect(
      readFileSync((await dl.path())!).length,
      `${group} MP3`,
    ).toBeGreaterThan(5_000);
    await page.reload();
    await page.waitForLoadState("networkidle");
  }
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

test("read PDF aloud: a file without text says so and does not leave the last file's text in the box", async ({
  page,
}) => {
  await routeModels(page, server.port);
  await page.goto("/read-pdf-aloud/");
  await page.waitForLoadState("networkidle");
  const choose = (name: string, pages: string[][]) =>
    page.locator('input[type="file"]').setInputFiles({
      name,
      mimeType: "application/pdf",
      buffer: pdf(pages),
    });
  const box = page.getByLabel("Text to speak");
  await choose("first.pdf", [["Only the first file says this."]]);
  await expect(page.getByText(/^1 page ·/)).toBeVisible({ timeout: 30_000 });
  await expect(box).toHaveValue(/Only the first file/);
  await choose("scan.pdf", [[], []]);
  await expect(page.getByText(/no OCR/).first()).toBeVisible();
  await expect(box).toHaveValue("");
});

for (const [path, label, pagesText, skip] of [
  [
    "/de/pdf-vorlesen-lassen/",
    "Text zum Vorlesen",
    /4 Seiten/,
    /Kopf- und Fußzeilen/,
  ],
  ["/es/leer-pdf-en-voz-alta/", "Texto para leer", /4 páginas/, /encabezados/],
  ["/pt/ler-pdf-em-voz-alta/", "Texto para ler", /4 páginas/, /cabeçalhos/],
  ["/fr/pdf-en-audio/", "Texte à lire", /4 pages/, /en-têtes/],
] as const) {
  test(`read PDF aloud ${path}: translated loader fills the tool`, async ({
    page,
  }) => {
    await routeModels(page, server.port);
    await page.goto(path);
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
    await expect(page.getByText(pagesText)).toBeVisible({ timeout: 30_000 });
    const box = page.getByLabel(label);
    await expect(box).toHaveValue(/Body line of page 1 says something useful/);
    await expect(box).not.toHaveValue(/Annual Report/);
    await page.getByLabel(skip).uncheck();
    await expect(box).toHaveValue(/Annual Report/);
  });
}
