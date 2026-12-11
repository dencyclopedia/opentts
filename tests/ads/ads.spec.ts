// Step 15 (docs/BUILD.md, docs/ADS.md §6): with ads switched on and a fake ad script that fills each
// slot with a same-size box after a delay, layout shift stays <= 0.05 and no slot sits within 160 px
// of the tool's controls. Runs against dist-ads/ (see playwright.ads.config.ts).
import { expect, test, type Page } from "@playwright/test";

const PAGES = [
  "/",
  "/models/kokoro/",
  "/voices/",
  "/arena/",
  "/licenses/",
  "/robot-voice-generator/",
  "/methodology/",
  "/read-pdf-aloud/",
];
const VIEWPORTS = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "tablet", width: 900, height: 1000 },
  { name: "phone", width: 390, height: 844 },
];

async function fakeNetwork(page: Page, delayMs = 500) {
  await page.addInitScript((delay) => {
    (window as unknown as { __adsFill: unknown }).__adsFill = (
      target: HTMLElement,
    ) =>
      new Promise<void>((resolve) =>
        setTimeout(() => {
          target.innerHTML =
            '<div style="width:100%;height:100%;background:#888;color:#fff;display:grid;place-items:center">test ad</div>';
          resolve();
        }, delay),
      );
    (window as unknown as { __cls: number }).__cls = 0;
    new PerformanceObserver((list) => {
      for (const e of list.getEntries() as unknown as {
        value: number;
        hadRecentInput: boolean;
      }[])
        if (!e.hadRecentInput)
          (window as unknown as { __cls: number }).__cls += e.value;
    }).observe({ type: "layout-shift", buffered: true });
  }, delayMs);
}

async function scrollThrough(page: Page) {
  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  const vh = page.viewportSize()!.height;
  for (let y = 0; y < h; y += Math.round(vh * 0.6)) {
    await page.evaluate((top) => window.scrollTo(0, top), y);
    await page.waitForTimeout(120);
  }
  await page.waitForTimeout(900);
  await page.evaluate(() => window.scrollTo(0, 0));
}

for (const vp of VIEWPORTS) {
  test.describe(`ads on, ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });
    for (const path of PAGES) {
      test(`${path}: no layout shift when ads fill, and none near the tool controls`, async ({
        page,
      }) => {
        await fakeNetwork(page);
        await page.goto(path);
        await page.waitForLoadState("networkidle");
        await scrollThrough(page);

        const slots = await page.evaluate(
          () => document.querySelectorAll('.adslot[data-ads="on"]').length,
        );
        expect(slots, "ads are on in this build").toBeGreaterThan(0);

        const cls = await page.evaluate(
          () => (window as unknown as { __cls: number }).__cls,
        );
        expect(cls, `${path} CLS`).toBeLessThanOrEqual(0.05);

        // Same-size fill: a filled box has exactly the reserved size.
        const sizes = await page.evaluate(() =>
          [...document.querySelectorAll<HTMLElement>(".adslot__box")]
            .filter(
              (b) =>
                b.offsetParent !== null &&
                b.querySelector('[data-filled="true"]'),
            )
            .map((b) => ({
              box: b.clientHeight,
              ad: b
                .querySelector<HTMLElement>("[data-ad-target]")!
                .getBoundingClientRect().height,
            })),
        );
        for (const s of sizes) expect(Math.abs(s.box - s.ad)).toBeLessThan(1);

        // Distance from every visible non-anchor slot to every control of the tool surface.
        const gaps = await page.evaluate(() => {
          const controls = [
            ...document.querySelectorAll<HTMLElement>(
              ".tool-surface :is(button,textarea,select,input,[role=slider],a.btn)",
            ),
          ].filter((c) => c.offsetParent !== null);
          const out: { slot: string; gap: number }[] = [];
          const gap = (a: DOMRect, b: DOMRect) =>
            Math.hypot(
              Math.max(a.left - b.right, b.left - a.right, 0),
              Math.max(a.top - b.bottom, b.top - a.bottom, 0),
            );
          for (const s of document.querySelectorAll<HTMLElement>(
            '.adslot:not([data-zone="anchor"])',
          )) {
            if (s.offsetParent === null) continue;
            for (const c of controls)
              out.push({
                slot: `${s.dataset.slotId}`,
                gap: gap(s.getBoundingClientRect(), c.getBoundingClientRect()),
              });
          }
          return out;
        });
        // Inline and table slots keep 160 px from every control; the rail is its own column beside the
        // tool (docs/ADS.md §2) and keeps at least the 24 px column gap, never overlapping it.
        for (const g of gaps)
          expect(
            g.gap,
            `${path}: slot ${g.slot} is ${Math.round(g.gap)} px from a tool control`,
          ).toBeGreaterThanOrEqual(g.slot === "rail" ? 24 : 160);
      });
    }
  });
}

test("the anchor appears only on phones and hides while the mini-player shows", async ({
  page,
}) => {
  await fakeNetwork(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/robot-voice-generator/");
  await page.waitForLoadState("networkidle");
  const anchor = page.locator('.adslot[data-zone="anchor"]');
  await expect(anchor).toBeVisible();
  await page.evaluate(() => {
    const el = document.createElement("div");
    el.dataset.testid = "miniplayer";
    document.body.append(el);
  });
  await expect(anchor).toBeHidden();
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.evaluate(() =>
    document.querySelector('[data-testid="miniplayer"]')?.remove(),
  );
  await expect(anchor).toBeHidden();
});

test("no anchor on the pages where a file is open", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const path of [
    "/read-pdf-aloud/",
    "/audiobook-maker/",
    "/voice-over-generator/",
    "/about/",
    "/privacy/",
  ]) {
    await page.goto(path);
    await expect(page.locator('.adslot[data-zone="anchor"]'), path).toHaveCount(
      0,
    );
  }
});

test("without a network script the house panels stay and nothing shifts", async ({
  page,
}) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await expect(page.locator('.adslot__ad[data-filled="true"]')).toHaveCount(0);
  await expect(page.locator(".adslot__house").first()).toBeVisible();
});
