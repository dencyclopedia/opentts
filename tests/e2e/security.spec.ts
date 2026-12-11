// The Content-Security-Policy must not break the site: no violation on any page, and the real
// eSpeak engine (WebAssembly, a blob audio URL, a download) still runs under it (PLAN §9.4).
import { existsSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import {
  routeModels,
  startModelServer,
  type ModelServer,
} from "../helpers/model-files";
import { builtPages } from "../helpers/dist";

async function collectViolations(page: Page) {
  await page.addInitScript(() => {
    (window as unknown as { __csp: string[] }).__csp = [];
    document.addEventListener("securitypolicyviolation", (e) =>
      (window as unknown as { __csp: string[] }).__csp.push(
        `${e.violatedDirective} ${e.blockedURI} ${e.sourceFile ?? ""}`,
      ),
    );
  });
  const consoleCsp: string[] = [];
  page.on("console", (m) => {
    if (/content security policy/i.test(m.text())) consoleCsp.push(m.text());
  });
  return async () => [
    ...(await page.evaluate(
      () => (window as unknown as { __csp: string[] }).__csp,
    )),
    ...consoleCsp,
  ];
}

test.describe("no CSP violation on any page", () => {
  const paths = builtPages()
    .map((p) => p.path)
    .filter((p) => !p.startsWith("/_dev"));
  for (const path of paths) {
    test(path, async ({ page }) => {
      const violations = await collectViolations(page);
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      await page.mouse.wheel(0, 4000); // lazy islands and the ad-free slots
      await page.waitForTimeout(400);
      expect(await violations()).toEqual([]);
    });
  }
});

test.describe("engine under the policy", () => {
  test.skip(!existsSync(".models/espeak-ng"), "eSpeak files not built");
  test.setTimeout(120_000);
  let server: ModelServer;
  test.beforeAll(async () => void (server = await startModelServer()));
  test.afterAll(() => server?.close());

  test("eSpeak loads, speaks and downloads with no violation", async ({
    page,
  }) => {
    const violations = await collectViolations(page);
    await routeModels(page, server.port);
    await page.goto("/?voice=espeak-ng:en-us");
    await page.waitForLoadState("networkidle");
    await page.getByRole("textbox").first().fill("Policy check sentence.");
    await page.getByTestId("speak").click();
    await expect(page.getByTestId("tool")).toHaveAttribute(
      "data-phase",
      "done",
      { timeout: 90_000 },
    );
    const [dl] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "WAV", exact: true }).click(),
    ]);
    expect(dl.suggestedFilename()).toMatch(/\.wav$/);
    // The MP3 encoder is a second WebAssembly module, fetched from a data URL.
    const [mp3] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "MP3", exact: true }).click(),
    ]);
    expect(mp3.suggestedFilename()).toMatch(/\.mp3$/);
    expect(await violations()).toEqual([]);
  });
});

test("the policy is enforced: an injected inline script is blocked", async ({
  page,
}) => {
  await page.goto("/about/");
  const result = await page.evaluate(
    () =>
      new Promise<string>((resolve) => {
        document.addEventListener("securitypolicyviolation", () =>
          resolve("blocked"),
        );
        const s = document.createElement("script");
        s.textContent = "window.__injected = 1";
        document.head.append(s);
        setTimeout(() => resolve("allowed"), 500);
      }),
  );
  expect(result).toBe("blocked");
});
