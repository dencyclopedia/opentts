// The pages' own-data sections: voice map, calculators, robot recipes, pronunciation weak spots, licence audit,
// blind listening test on a language page, and the network list. All numbers on them come from data/.
import { expect, test } from "@playwright/test";

test("voices page: the voice map filters by language and shows closest voices", async ({
  page,
}) => {
  await page.goto("/voices/");
  const map = page.locator("#map");
  await expect(map.getByRole("heading", { level: 2 })).toContainText(
    "Voice map",
  );
  await page.waitForFunction(
    () => !document.querySelector("#map astro-island[ssr]"),
  );
  const dots = map.locator(".vmap__dot:not([data-off])");
  const english = await dots.count();
  expect(english).toBeGreaterThan(20);
  await map.getByRole("button", { name: /^French/ }).click();
  const french = await map.locator(".vmap__dot:not([data-off])").count();
  expect(french).toBeGreaterThan(0);
  expect(french).toBeLessThan(english);
  await map
    .locator(".vmap__dot:not([data-off])")
    .first()
    .click({ force: true });
  await expect(map.getByText("Closest voices")).toBeVisible();
  await expect(
    map.getByRole("link", { name: "Use this voice" }),
  ).toHaveAttribute("href", /^\/\?voice=[^:]+:.+/);
});

test("calculators answer from measured numbers", async ({ page }) => {
  await page.goto("/audiobook-maker/");
  const calc = page.locator(".calc");
  await expect(calc.getByRole("heading", { level: 2 })).toContainText(
    "How long will my document take",
  );
  const rowsBefore = await calc.locator("tbody tr").allInnerTexts();
  await calc.locator("[data-words]").fill("1000");
  await expect
    .poll(async () => (await calc.locator("tbody tr").allInnerTexts())[0])
    .not.toBe(rowsBefore[0]);
  await page.goto("/voice-over-generator/");
  const vo = page.locator(".calc");
  await vo.locator("[data-seconds]").fill("30");
  await expect(vo.locator("[data-fit]")).toContainText("In 30 seconds");
});

test("robot page lists recipes with real clips and settings", async ({
  page,
  request,
}) => {
  await page.goto("/robot-voice-generator/");
  const cards = page.locator("#recipes .recipe");
  await expect(cards).toHaveCount(6);
  await expect(cards.nth(1)).toContainText("30 Hz");
  const src = await cards.first().locator("audio").getAttribute("src");
  const res = await request.get(src!);
  expect(res.status()).toBe(200);
  expect((await res.body()).length).toBeGreaterThan(5000);
  await cards
    .nth(1)
    .getByRole("link", { name: /Open with these settings/ })
    .click();
  await expect(page).toHaveURL(/recipe=dalek/);
});

test("pronunciation page shows where eSpeak NG is weaker", async ({ page }) => {
  await page.goto("/pronunciation/");
  const sec = page.locator("#weak-h").locator("xpath=..");
  await expect(sec.locator("tbody tr").first()).toContainText("Weaker");
});

test("licenses page lists the pinned revision of each shown model", async ({
  page,
}) => {
  await page.goto("/licenses/");
  const rows = page.locator("#audit-h").locator("xpath=..").locator("tbody tr");
  expect(await rows.count()).toBeGreaterThanOrEqual(6);
  await expect(rows.first()).toContainText(/[0-9a-f]{7}/);
});

test("language page has a blind test limited to that language", async ({
  page,
}) => {
  await page.goto("/german-text-to-speech/#blind");
  const sec = page.locator("#blind");
  await expect(sec.getByRole("heading", { level: 2 })).toContainText("German");
  await page.waitForFunction(
    () => !document.querySelector("#blind astro-island[ssr]"),
  );
  const options = await sec.locator("select option").allInnerTexts();
  expect(options).toEqual(["German"]);
});

test("network list groups the page's requests", async ({ page }) => {
  await page.goto("/robot-voice-generator/");
  await page.getByRole("button", { name: /See every network request/ }).click();
  const sum = page.locator("[data-proof-sum]");
  await expect(sum).toContainText(/\d+ requests so far/);
  await expect(page.locator("[data-proof-list] li").first()).toContainText(
    "This site",
  );
});
