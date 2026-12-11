import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";
import { readdir, rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { THEME_SCRIPT } from "./src/theme/theme-script.ts";
import { SITE_URL, R2_BASE } from "./src/site.config.ts";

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
          pattern: "/_dev/engine",
          entrypoint: "./src/dev/engine.astro",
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
          pattern: "/_dev/labs",
          entrypoint: "./src/dev/labs.astro",
        });
        injectRoute({
          pattern: "/_dev/tokens",
          entrypoint: "./src/dev/tokens.astro",
        });
      },
    },
  };
}

// ONNX Runtime's .wasm files (15 and 29 MB) are served from the models bucket, not from the
// site: Cloudflare Workers assets are limited to 25 MiB, and the files are only needed when a
// visitor loads a model. Bundling emits them anyway, so drop them after the build.
function dropOrtWasm() {
  return {
    name: "drop-ort-wasm",
    hooks: {
      "astro:build:done": async ({ dir }) => {
        const assets = fileURLToPath(new URL("_astro/", dir));
        for (const f of await readdir(assets))
          if (/^(ort-wasm|phonon_tts|espeak).*\.wasm$/.test(f))
            await rm(assets + f);
      },
    },
  };
}

export default defineConfig({
  site: SITE_URL,
  output: "static",
  // The ads test builds a second copy with ads switched on next to the normal one.
  outDir: process.env.ASTRO_OUT_DIR ?? "dist",
  trailingSlash: "always",
  build: { format: "directory" },
  integrations: [react(), devRoutes(), dropOrtWasm()],
  vite: { plugins: [tailwindcss()] },
  // Content-Security-Policy, written by Astro as a <meta> tag with a hash for every inline script
  // and style it emits (headers cannot carry per-page hashes on Workers assets).
  // data: in connect-src: the MP3 encoder (wasm-media-encoders) fetches its own embedded wasm as a data URL.
  // wasm-unsafe-eval: the speech engines are WebAssembly. No 'unsafe-inline' for scripts.
  security: {
    csp: {
      algorithm: "SHA-256",
      directives: [
        "default-src 'self'",
        `connect-src 'self' data: ${R2_BASE} https://cloudflareinsights.com https://challenges.cloudflare.com`,
        `media-src 'self' blob: data: ${R2_BASE}`,
        "img-src 'self' data: blob:",
        "font-src 'self'",
        "worker-src 'self' blob:",
        "frame-src https://challenges.cloudflare.com",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
      ],
      // Style attributes cannot run code; React and the pages set a few (custom properties, sizes).
      styleDirective: {
        resources: [{ resource: "'unsafe-inline'", kind: "attribute" }],
      },
      scriptDirective: {
        hashes: [
          `sha256-${createHash("sha256").update(THEME_SCRIPT).digest("base64")}`,
        ],
        resources: [
          "'self'",
          "'wasm-unsafe-eval'",
          "https://static.cloudflareinsights.com",
          "https://challenges.cloudflare.com",
          R2_BASE,
        ],
      },
    },
  },
});
