# Deployment ({Brand})

The site is one Cloudflare Worker (`worker/index.ts`) with static assets (`dist/`), one R2 bucket for model files and one D1 database. `wrangler.jsonc` holds the bindings. Pushes to `main` build and deploy through the connected repository (build command `pnpm build`).

## What the Worker does

| Path | Handled by |
|---|---|
| `/_astro/*`, `/fonts/*`, `/og/*` | static assets directly (not through the Worker); cache headers from `public/_headers` |
| `/models/<key>` | Worker, reads R2 with Range support, immutable cache. For `samples/`, `tricky/`, `language-tests/`, `supertonic-3/`, `kokoro-82m/`, `piper/` and `pocket-tts/` a file the bucket does not have comes from the static assets (`public/models/`; at most 25 MiB per file) |
| `/api/*` | Worker (votes, reports, events, stats); `default-src 'none'` CSP, nosniff, no framing |
| everything else | Worker, then the static assets binding (pages, 404 with status 404) |

For every request the Worker also: redirects `www.{Domain}` and plain `http` to `https://{Domain}` in one 301 hop; adds `X-Robots-Tag: noindex, nofollow` on any host other than `{Domain}` (workers.dev previews, localhost); adds the security headers (`public/_headers` covers the static files).

## Build variables (Cloudflare build settings)

| Variable | Meaning |
|---|---|
| `PUBLIC_TURNSTILE_SITE_KEY` | Turnstile widget key; the secret goes in as the Worker secret `TURNSTILE_SECRET` |
| `PUBLIC_CF_ANALYTICS_TOKEN` | Web Analytics token (32 hex); the beacon is only rendered when it is set |
| `PUBLIC_ADS_ENABLED` | never set in production until the owner decides (`docs/ADS.md`) |

## Production setup (owner, once)

1. Register `{Domain}`; add it to Cloudflare; attach it to the Worker as a custom domain (and `www.{Domain}`, so the Worker can redirect it).
2. Turn on "Always Use HTTPS" (the Worker also redirects `http` for non-local hosts).
3. R2: attach the custom domain `models.{Domain}` to bucket `opentts-models`; CORS: allow `GET`, `HEAD` and the `Range` header from `https://{Domain}`; cache rule: cache everything, edge TTL one year (keys contain the model revision, so they never change). The site loads models from its own `/models/` path (the Worker reads R2), which is what production uses; the separate domain is optional.
4. Set the build variables above; `wrangler secret put TURNSTILE_SECRET`.
5. Done 2026-12-12: all 827 files were hash-verified in R2 and the `/api/ingest` route, `worker/ingest-*.ts` and the upload scripts were deleted (restore them from git history if a new model needs uploading).

## Verify

```bash
pnpm verify:deploy https://<preview-host>
pnpm verify:deploy https://{Domain} --prod
```

The script checks: page and CSP, security headers, noindex on previews and indexable on production, a 404 status, `/api/`, robots and sitemap, an R2 range request, immutable cache on hashed files; with `--prod` also the `www` and `http` redirects and that `models.{Domain}` resolves.

Last run against the preview host (2026-12-11): 14 of 14 passed; the real eSpeak engine loaded from R2 and spoke with no CSP violation. The `--prod` checks have not run: there is no production domain yet.
