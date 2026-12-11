// Step 17: Lighthouse CI with the docs/SEO.md §7 budgets, mobile profile, one URL per page type.
// Run after a build:  pnpm lhci   (uses the pre-installed Chromium when present)
const { existsSync } = require("node:fs");
const chrome = process.env.PW_CHROMIUM_PATH || "/opt/pw-browsers/chromium";
const PORT = 4350;
const url = (p) => `http://localhost:${PORT}${p}`;

module.exports = {
  ci: {
    collect: {
      startServerCommand: `node scripts/serve-dist.mjs ${PORT}`,
      startServerReadyPattern: "serving",
      url: [
        "/", // home (tool page, localized pages share the template)
        "/models/kokoro/", // model page
        "/spanish-text-to-speech/", // language page
        "/voices/", // data: table + map
        "/arena/", // data: battle + tables
        "/licenses/", // data: table
        "/robot-voice-generator/", // task tool
        "/methodology/", // prose + data
        "/about/", // prose
      ].map(url),
      numberOfRuns: 3,
      settings: {
        // Lighthouse's default mobile profile: emulated phone, slow 4G, 4x CPU slowdown.
        chromeFlags:
          "--no-sandbox --headless=new --use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader",
      },
      ...(existsSync(chrome) ? { chromePath: chrome } : {}),
    },
    assert: {
      aggregationMethod: "median",
      assertions: {
        "categories:performance": ["error", { minScore: 0.9 }],
        "categories:seo": ["error", { minScore: 1 }],
        "categories:accessibility": ["error", { minScore: 0.95 }],
        "categories:best-practices": ["error", { minScore: 0.95 }],
        "largest-contentful-paint": ["error", { maxNumericValue: 2000 }],
        "cumulative-layout-shift": ["error", { maxNumericValue: 0.05 }],
        "total-blocking-time": ["error", { maxNumericValue: 200 }],
      },
    },
    upload: { target: "filesystem", outputDir: ".lighthouseci" },
  },
};
