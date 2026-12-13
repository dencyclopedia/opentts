// The long-text interface (estimate notice, progress bar, export progress, resume banner) on a
// desktop and a phone: no axe violations, nothing wider than the screen, touch targets of 44 px.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const LONG =
  "The lighthouse keeper climbed the last step and watched the fog. ".repeat(
    400,
  );

async function open(page: Page, chunkDelayMs: number) {
  const q = new URLSearchParams();
  q.set("fake", JSON.stringify({ downloadMs: 50, chunkDelayMs }));
  await page.goto(`/_dev/tool/?${q}`);
  await expect(page.getByTestId("tool")).toBeVisible();
  await page.getByLabel("Text to speak").fill(LONG);
}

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

const noSideScroll = async (page: Page) =>
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);

for (const [name, viewport] of [
  ["desktop", { width: 1366, height: 900 }],
  ["phone", { width: 390, height: 844 }],
] as const) {
  test.describe(name, () => {
    test.use({ viewport });
    test.setTimeout(90_000);

    test("long run: notice, progress and export progress are accessible and fit the screen", async ({
      page,
    }) => {
      await open(page, 25);
      await page.getByTestId("speak").click();
      await expect(page.getByTestId("long-note")).toBeVisible();
      await expect(page.getByTestId("gen-progress")).toBeVisible();
      await axe(page);
      await noSideScroll(page);
      const dismiss = page
        .getByTestId("long-note")
        .getByRole("button", { name: "Dismiss" });
      const box = await dismiss.boundingBox();
      expect(box!.height).toBeGreaterThanOrEqual(44);
      await expect(page.getByTestId("gen-progress")).toBeHidden({
        timeout: 80_000,
      });
      await axe(page);
    });

    test("resume banner is accessible and its buttons are tappable", async ({
      page,
    }) => {
      await open(page, 40);
      await page.getByTestId("speak").click();
      await expect(page.getByTestId("gen-progress")).toBeVisible();
      await page.waitForTimeout(1500);
      await page.getByTestId("stop").click();
      await page.reload();
      const banner = page.getByTestId("resume");
      await expect(banner).toBeVisible();
      await axe(page);
      await noSideScroll(page);
      for (const id of ["resume-go", "resume-discard"]) {
        const box = await page.getByTestId(id).boundingBox();
        expect(box!.height).toBeGreaterThanOrEqual(44);
      }
      await page.getByTestId("resume-discard").click();
    });
  });
}
