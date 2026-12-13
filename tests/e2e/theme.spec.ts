import { expect, test } from "@playwright/test";

/** Records every value data-theme takes on <html>, from before the first paint. */
const trackTheme = () => {
  const seen: (string | null)[] = [];
  (window as unknown as { __themes: typeof seen }).__themes = seen;
  // The init script runs before <html> exists, so observe the document itself.
  new MutationObserver(() =>
    seen.push(document.documentElement.getAttribute("data-theme")),
  ).observe(document, {
    attributes: true,
    attributeFilter: ["data-theme"],
    subtree: true,
  });
};
const themes = (page: import("@playwright/test").Page) =>
  page.evaluate(() => (window as unknown as { __themes: string[] }).__themes);

test.describe("theme", () => {
  test.describe("without JavaScript", () => {
    test.use({ javaScriptEnabled: false });
    test("falls back to the dark theme", async ({ page }) => {
      await page.goto("/about/");
      expect(
        await page.evaluate(
          () => getComputedStyle(document.documentElement).backgroundColor,
        ),
      ).toBe("rgb(10, 12, 16)");
    });
  });

  test("follows prefers-color-scheme: dark without a flash", async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.addInitScript(trackTheme);
    await page.goto("/about/");
    expect(await themes(page)).toEqual(["dark"]);
  });

  test("follows prefers-color-scheme: light without a flash", async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.addInitScript(trackTheme);
    await page.goto("/about/");
    expect(await themes(page)).toEqual(["light"]);
  });

  test("toggle persists across reload with no flash", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/about/");
    await page.getByRole("button", { name: "Switch to light theme" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await expect(
      page.getByRole("button", { name: "Switch to dark theme" }),
    ).toBeVisible();

    const reloaded = await page.context().newPage();
    await reloaded.addInitScript(trackTheme);
    await reloaded.goto("/about/");
    expect(await themes(reloaded)).toEqual(["light"]);
  });
});

test("self-hosted fonts load", async ({ page }) => {
  await page.goto("/");
  const loaded = await page.evaluate(async () => {
    await document.fonts.ready;
    return ["Geist", "Geist Mono", "Instrument Serif"].map((f) =>
      document.fonts.check(`16px "${f}"`),
    );
  });
  expect(loaded).toEqual([true, true, true]);
  const faces = await page.evaluate(() =>
    [...document.fonts]
      .filter((f) => f.status === "loaded")
      .map((f) => f.family),
  );
  expect(faces.join()).toContain("Geist");
});
