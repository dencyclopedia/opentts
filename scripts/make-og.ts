// Draws the share images (docs/SEO.md §9) and the favicon PNGs in headless Chromium and writes them
// to public/og/ and public/. Run after a data change: pnpm build && node scripts/make-og.ts
// The images are committed, like the Voice Field posters.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const PORT = 4398;
const chromePath = "/opt/pw-browsers/chromium";
const OUT = new URL("../public/", import.meta.url).pathname;
mkdirSync(`${OUT}og`, { recursive: true });

const server = spawn(
  "pnpm",
  ["exec", "astro", "preview", "--port", String(PORT), "--ignore-lock"],
  {
    stdio: "ignore",
  },
);
try {
  for (let i = 0; i < 50; i++) {
    try {
      if ((await fetch(`http://localhost:${PORT}/`)).ok) break;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  const routes: {
    slug: string;
    h1: string;
    figure: { value: string; label: string };
  }[] = await (await fetch(`http://localhost:${PORT}/og/manifest.json`)).json();
  const browser = await chromium.launch({
    ...(existsSync(chromePath) ? { executablePath: chromePath } : {}),
  });
  const page = await browser.newPage({
    viewport: { width: 1200, height: 630 },
    deviceScaleFactor: 1,
  });
  // The about page already loads the site fonts; the card is drawn over it.
  await page.goto(`http://localhost:${PORT}/about/`, {
    waitUntil: "networkidle",
  });
  const brand = await page.evaluate(
    () => document.querySelector(".site-header a")?.textContent?.trim() ?? "",
  );
  for (const r of routes) {
    await page.evaluate(
      ({ h1, figure, brand }) => {
        document.getElementById("og-card")?.remove();
        const el = document.createElement("div");
        el.id = "og-card";
        el.style.cssText =
          "position:fixed;inset:0;z-index:99999;display:flex;flex-direction:column;justify-content:space-between;padding:64px;box-sizing:border-box;color:#f2f3f7;font-family:Geist,system-ui,sans-serif;background:radial-gradient(900px 500px at 85% 15%,rgba(124,140,255,.45),transparent 60%),radial-gradient(700px 420px at 10% 100%,rgba(255,124,168,.28),transparent 60%),radial-gradient(600px 360px at 95% 100%,rgba(124,255,208,.22),transparent 60%),#0a0c10";
        const top = document.createElement("div");
        top.style.cssText =
          "font-size:34px;font-weight:600;letter-spacing:-.01em;display:flex;gap:14px;align-items:center";
        top.textContent = brand;
        const mid = document.createElement("div");
        mid.style.cssText =
          "font-size:76px;line-height:1.05;font-weight:600;letter-spacing:-.025em;max-width:1000px";
        mid.textContent = h1;
        const bottom = document.createElement("div");
        bottom.style.cssText = "display:flex;align-items:baseline;gap:18px";
        const num = document.createElement("span");
        num.style.cssText =
          "font-size:96px;font-weight:600;color:#7c8cff;letter-spacing:-.03em";
        num.textContent = figure.value;
        const lab = document.createElement("span");
        lab.style.cssText = "font-size:36px;color:#b7bdcc";
        lab.textContent = figure.label;
        bottom.append(num, lab);
        el.append(top, mid, bottom);
        document.body.append(el);
      },
      { h1: r.h1, figure: r.figure, brand },
    );
    await page.waitForTimeout(60);
    writeFileSync(
      `${OUT}og/${r.slug}.png`,
      await page.screenshot({ clip: { x: 0, y: 0, width: 1200, height: 630 } }),
    );
    console.log("og", r.slug);
  }
  const svg = (
    await (await fetch(`http://localhost:${PORT}/favicon.svg`)).text()
  ).replace("<svg ", '<svg width="100%" height="100%" ');
  for (const [file, size] of [
    ["favicon-32.png", 32],
    ["apple-touch-icon.png", 180],
    ["favicon-512.png", 512],
  ] as const) {
    const p = await browser.newPage({
      viewport: { width: size, height: size },
    });
    await p.setContent(
      `<body style="margin:0;background:transparent">${svg}</body>`,
    );
    writeFileSync(
      `${OUT}${file}`,
      await p.screenshot({ omitBackground: true }),
    );
    await p.close();
    console.log("icon", file);
  }
  await browser.close();
} finally {
  server.kill();
}
