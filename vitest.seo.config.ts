import { defineConfig } from "vitest/config";

// Needs a built site: run `pnpm build` first (CI does).
export default defineConfig({
  test: { include: ["tests/seo/**/*.test.ts"] },
});
