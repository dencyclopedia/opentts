import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import { SITE_URL } from "./src/site.config.ts";

// Astro does not route folders that start with "_", so the dev pages live in
// src/dev/ and are injected at /_dev/<name>/ (noindex, excluded from the sitemap).
function devRoutes() {
  return {
    name: "dev-routes",
    hooks: {
      "astro:config:setup": ({ injectRoute }) => {
        injectRoute({
          pattern: "/_dev",
          entrypoint: "./src/dev/index.astro",
        });
        injectRoute({
          pattern: "/_dev/field",
          entrypoint: "./src/dev/field.astro",
        });
        injectRoute({
          pattern: "/_dev/tool",
          entrypoint: "./src/dev/tool.astro",
        });
        injectRoute({
          pattern: "/_dev/tokens",
          entrypoint: "./src/dev/tokens.astro",
        });
      },
    },
  };
}

export default defineConfig({
  site: SITE_URL,
  output: "static",
  trailingSlash: "always",
  build: { format: "directory" },
  integrations: [
    react(),
    sitemap({ filter: (page) => !page.includes("/_dev/") }),
    devRoutes(),
  ],
  vite: { plugins: [tailwindcss()] },
});
