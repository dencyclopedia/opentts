// Step 18 (docs/DESIGN.md §10): axe at WCAG 2.2 AA on every page at desktop and phone width and in
// the interactive states, keyboard reach and focus visibility, 200% zoom and 320 px reflow, reduced
// motion, touch target size, landmarks and heading order.
import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const PAGES = [
  ...readFileSync("dist/sitemap-0.xml", "utf8").matchAll(
    /<loc>https:\/\/[^/]+(\/[^<]*)<\/loc>/g,
  ),
].map((m) => m[1]!);
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const violations = async (page: Page) =>
  (await new AxeBuilder({ page }).withTags(TAGS).analyze()).violations.map(
    (v) => `${v.id}: ${v.nodes[0]?.target}`,
  );

async function open(page: Page, path: string) {
  await page.goto(path);
  await page.waitForLoadState("networkidle");
}

test("the sitemap lists pages to test", () =>
  expect(PAGES.length).toBeGreaterThan(20));

for (const vp of [
  { name: "desktop", width: 1280, height: 800 },
  { name: "phone", width: 390, height: 844 },
]) {
  test.describe(`axe WCAG 2.2 AA, ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });
    for (const path of PAGES) {
      test(path, async ({ page }) => {
        await open(page, path);
        expect(await violations(page)).toEqual([]);
      });
    }
  });
}

test.describe("axe in interactive states", () => {
  test("arena: own-text and side-by-side modes", async ({ page }) => {
    await open(page, "/arena/");
    for (const name of [/Your text/, /Side by side/]) {
      await page.getByRole("tab", { name }).click();
      await page.waitForTimeout(400); // let colour transitions finish before axe reads them
      expect(await violations(page), String(name)).toEqual([]);
    }
  });
  test("voices: filter bar with a filter applied", async ({ page }) => {
    await open(page, "/voices/");
    await page
      .getByLabel(/search/i)
      .first()
      .fill("a");
    expect(await violations(page)).toEqual([]);
  });
  test("tool: voice picker open", async ({ page }) => {
    await open(page, "/");
    await page.getByTestId("voice-chip").click();
    await expect(page.getByRole("dialog")).toBeVisible();
    expect(await violations(page)).toEqual([]);
  });
  test("tool: dark and light with a long text", async ({ page }) => {
    for (const scheme of ["dark", "light"] as const) {
      await page.emulateMedia({ colorScheme: scheme });
      await open(page, "/");
      await page.getByRole("textbox").first().fill("Hello there. ".repeat(40));
      expect(await violations(page), scheme).toEqual([]);
    }
  });
});

test.describe("keyboard", () => {
  for (const path of [
    "/",
    "/arena/",
    "/voices/",
    "/models/kokoro/",
    "/robot-voice-generator/",
    "/licenses/",
  ]) {
    test(`${path}: Tab reaches the content, every stop shows a focus ring, the skip link works`, async ({
      page,
    }) => {
      await open(page, path);
      await page.keyboard.press("Tab");
      const skip = page.locator(".skip-link");
      await expect(skip).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(page.locator("#main")).toBeFocused();
      const bad: string[] = [];
      const seen = new Set<string>();
      for (let i = 0; i < 60; i++) {
        await page.keyboard.press("Tab");
        const r = await page.evaluate(() => {
          const el = document.activeElement as HTMLElement | null;
          if (!el || el === document.body) return null;
          const cs = getComputedStyle(el);
          const ring =
            (cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0) ||
            cs.boxShadow !== "none";
          const id = `${el.tagName}.${el.className}|${el.textContent?.trim().slice(0, 30)}|${el.getAttribute("aria-label") ?? ""}`;
          return { id, ring, visible: el.getBoundingClientRect().width > 0 };
        });
        if (!r) break;
        if (seen.has(r.id)) continue;
        seen.add(r.id);
        if (!r.ring) bad.push(r.id);
      }
      expect(seen.size, "Tab moved focus").toBeGreaterThan(5);
      expect(bad, "controls with no visible focus ring").toEqual([]);
    });
  }
  test("a dialog traps focus and Escape closes it, returning focus", async ({
    page,
  }) => {
    await open(page, "/");
    const chip = page.getByTestId("voice-chip");
    await chip.focus();
    await page.keyboard.press("Enter");
    const dlg = page.getByRole("dialog");
    await expect(dlg).toBeVisible();
    for (let i = 0; i < 25; i++) {
      await page.keyboard.press("Tab");
      expect(
        await dlg.evaluate((d) => d.contains(document.activeElement)),
      ).toBe(true);
    }
    await page.keyboard.press("Escape");
    await expect(dlg).toBeHidden();
    await expect(chip).toBeFocused();
  });
});

test.describe("zoom and reflow", () => {
  for (const [label, width] of [
    ["200% zoom (640 px)", 640],
    ["400% zoom (320 px)", 320],
  ] as const) {
    test.describe(label, () => {
      test.use({ viewport: { width, height: 800 } });
      for (const path of PAGES) {
        test(`${path} has no sideways page scroll`, async ({ page }) => {
          await open(page, path);
          const over = await page.evaluate(
            () =>
              document.documentElement.scrollWidth -
              document.documentElement.clientWidth,
          );
          expect(over, "page is wider than the window").toBeLessThanOrEqual(1);
        });
      }
    });
  }
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });
  test("the proof numbers show their final value at once and nothing keeps animating", async ({
    page,
  }) => {
    await open(page, "/");
    const finals = await page.locator(".stat__n").evaluateAll((els) =>
      els.map((e) => ({
        shown: e.textContent,
        want: (e as HTMLElement).dataset["count"],
      })),
    );
    for (const f of finals)
      expect(Number(f.shown!.replace(/\D/g, ""))).toBe(Number(f.want));
    const running = await page.evaluate(
      () =>
        document
          .getAnimations()
          .filter(
            (a) =>
              a.playState === "running" &&
              a.effect?.getTiming().iterations === Infinity,
          ).length,
    );
    expect(running, "infinite animations").toBe(0);
  });
  test("the voice field falls back to the still poster", async ({ page }) => {
    await open(page, "/");
    await expect(page.locator(".voice-field").first()).toHaveAttribute(
      "data-renderer",
      "poster",
    );
  });
});

test.describe("touch targets on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });
  for (const path of [
    "/",
    "/arena/",
    "/voices/",
    "/models/kokoro/",
    "/robot-voice-generator/",
  ]) {
    test(`${path}: buttons and fields are at least 44 px tall`, async ({
      page,
    }) => {
      await open(page, path);
      const small = await page.evaluate(() => {
        const out: string[] = [];
        for (const el of document.querySelectorAll<HTMLElement>(
          "button, select, input:not([type=hidden]):not([type=range]):not([type=checkbox]):not([type=radio]), textarea, summary, [role=button], [role=tab]",
        )) {
          const r = el.getBoundingClientRect();
          if (r.width === 0 || r.height === 0) continue;
          if (r.height < 44 - 0.5)
            out.push(
              `${el.tagName}.${el.className.toString().slice(0, 30)} "${(el.textContent ?? "").trim().slice(0, 24)}" ${Math.round(r.height)}px`,
            );
        }
        return out;
      });
      expect(small, "targets under 44 px").toEqual([]);
    });
  }
});

test.describe("structure", () => {
  for (const path of PAGES) {
    test(`${path}: landmarks, one h1 and no skipped heading level`, async ({
      page,
    }) => {
      await open(page, path);
      for (const role of ["banner", "main", "contentinfo"] as const)
        expect(await page.getByRole(role).count(), role).toBe(1);
      const levels = await page.evaluate(() =>
        [...document.querySelectorAll("h1,h2,h3,h4,h5,h6")]
          .filter((h) => (h as HTMLElement).offsetParent !== null)
          .map((h) => Number(h.tagName[1])),
      );
      expect(levels.filter((l) => l === 1).length, "h1 count").toBe(1);
      for (let i = 1; i < levels.length; i++)
        expect(
          levels[i]! - levels[i - 1]!,
          `heading jump in ${levels.join("")}`,
        ).toBeLessThanOrEqual(1);
    });
  }
});
