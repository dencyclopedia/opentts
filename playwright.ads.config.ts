import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

// Step 15: builds a second copy of the site with ads switched on (PUBLIC_ADS_ENABLED) into
// dist-ads/ and tests it with a fake ad script. The normal build never contains ad code.
const preinstalled =
  process.env.PW_CHROMIUM_PATH ?? "/opt/pw-browsers/chromium";
const executablePath = existsSync(preinstalled) ? preinstalled : undefined;

export default defineConfig({
  testDir: "tests/ads",
  fullyParallel: true,
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL: "http://localhost:4322", trace: "off" },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        launchOptions: {
          ...(executablePath ? { executablePath } : {}),
          args: [
            "--no-sandbox",
            "--use-gl=angle",
            "--use-angle=swiftshader",
            "--enable-unsafe-swiftshader",
            "--ignore-gpu-blocklist",
          ],
        },
      },
    },
  ],
  webServer: {
    command:
      "ASTRO_OUT_DIR=dist-ads PUBLIC_ADS_ENABLED=true pnpm build && ASTRO_OUT_DIR=dist-ads pnpm preview --port 4322 --ignore-lock",
    url: "http://localhost:4322/",
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
