import js from "@eslint/js";
import tseslint from "typescript-eslint";
import astro from "eslint-plugin-astro";
import jsxA11y from "eslint-plugin-jsx-a11y";
import globals from "globals";

export default [
  {
    ignores: [
      "dist/",
      "dist-ads/",
      ".lighthouseci/",
      "lighthouserc.cjs",
      "vendor/",
      ".astro/",
      "node_modules/",
      ".wrangler/",
      "test-results/",
      "playwright-report/",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...astro.configs["flat/recommended"],
  ...astro.configs["flat/jsx-a11y-recommended"],
  {
    files: ["**/*.{tsx,jsx}"],
    plugins: { "jsx-a11y": jsxA11y },
    rules: { ...jsxA11y.flatConfigs.recommended.rules },
  },
  {
    // A scrollable region must be focusable so keyboard users can scroll it (axe: scrollable-region-focusable).
    files: ["**/*.astro"],
    rules: {
      "astro/jsx-a11y/no-noninteractive-tabindex": [
        "error",
        { roles: ["region", "tabpanel"] },
      ],
    },
  },
  { languageOptions: { globals: { ...globals.browser, ...globals.node } } },
];
