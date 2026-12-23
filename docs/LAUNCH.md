# Launch checklist ({Brand})

One list for `SITE-PLAN.md` §5, `docs/SEO.md` §14, the device matrix (`PLAN.md` §9.3) and the launch actions (`docs/SEO.md` §13). Each line says whether code or a test proves it (**auto**) or only a person can close it (**owner**). `pnpm launch:gate` prints the owner items that are still open and exits 1 until they are closed. Nothing here is submitted or published by the build.

## A. Proven by tests (re-run before launch)

| Item | Evidence |
|---|---|
| Every page has a unique title, description, H1, canonical | `pnpm test:seo` (`seo.test.ts`) |
| hreflang on the 5 tool pages, nowhere else | `seo.test.ts` |
| JSON-LD present with required fields; no ratings or invented FAQ | `seo.test.ts` |
| Sitemap lists exactly the indexable pages; robots blocks `/api/` and `/_dev/` | `seo.test.ts` |
| 404 page is `noindex`; Worker serves it with status 404 (`not_found_handling: 404-page`) | `seo.test.ts`, `wrangler.jsonc` |
| No broken internal links; every page within two clicks | `seo.test.ts` |
| OG images exist for all pages | `seo.test.ts` (`pnpm exec node scripts/make-og.ts` regenerates) |
| Lighthouse budgets on all page types | `pnpm lhci` (nine representative URLs, median of three runs) |
| JS, fonts, image budgets | `budgets.test.ts` |
| No placeholder text, localized pages differ from English | `copy.test.ts` |
| Quality gate: measured dates within 92 days, licence link wherever a model is named, one owner page per primary search | `quality-gate.test.ts` |
| CSP, security headers, Permissions-Policy, no cross-origin isolation | `security.test.ts`, `e2e/security.spec.ts`, `e2e/api.spec.ts` |
| Privacy: no request carries typed text, PDF or EPUB content, on every engine and task page, with analytics on | `e2e/*.spec.ts` (`analytics`, `tasks`, `piper`, `kokoro`, `supertonic`, `kitten`, `phonon`, `espeak-speech`) |
| Privacy with ads on | `pnpm test:ads` (ads loader runs against a fake network; no real ad network is wired) |
| Accessibility (WCAG 2.2 AA axe, keyboard, reflow, touch targets, reduced motion) | `tests/a11y/hardening.spec.ts` |
| Dependency licences compatible with GPL-3.0; `NOTICE.md` current | `pnpm licenses:check` |
| Votes, reports and events reach the Worker and store only allowed fields | `scripts/e2e-api.sh` |

## B. Owner actions (open until `pnpm launch:gate` is green)

1. **Domain** registered; trademark search for the brand. (`DOMAIN_REGISTERED=yes` for the gate.)
2. **Cloudflare**: attach the domain to the Worker; add `www` and `http` redirects (301, one hop); attach `models.{Domain}` to the R2 bucket with CORS for the site origin; confirm preview hosts send `X-Robots-Tag: noindex` (`docs/DEPLOY.md`; `pnpm verify:deploy`).
3. **Turnstile**: create the widget; `PUBLIC_TURNSTILE_SITE_KEY` at build, `TURNSTILE_SECRET` as a Worker secret. Site key is committed in `src/site.config.ts` (public); only the secret is still needed.
4. **Analytics**: not at launch (owner decision 2026-12-12: Google Analytics is added later; the Cloudflare beacon stays off, `PUBLIC_CF_ANALYTICS_TOKEN` unset). When added, update the CSP (`astro.config.mjs`), the privacy wording and the analytics e2e test first.
5. **Search Console** (DNS TXT) and **Bing** verification; submit `/sitemap-index.xml`; check `hreflang` with a crawler.
6. **IndexNow**: choose a key, add `public/<key>.txt`, run `INDEXNOW_KEY=<key> node scripts/indexnow.ts` after the first production deploy.
7. **Rich Results Test** on one page of each type (home, model, language, arena, licenses): manual, not automatable here.
8. **Review** of `/de/ /es/ /pt/ /fr/` (copy and tool strings): done as an AI review on 2026-12-23, accepted by the owner, and the visible draft notes are gone. A native speaker reading them is still worth having; record reviewer and date in `data/i18n-review.json`.
9. **Licence check by a person**: read each licence text linked on `/licenses/`; set `humanChecked` once confirmed. Pocket TTS stays hidden until its gate text is approved.
10. **Seed listener panel** (`SITE-PLAN.md` §5, step 12g) so the arena shows preference data on day one; until then the page says ratings start after 200 votes.
11. ~~Remove `/api/ingest`~~ done 2026-12-12 (827 files verified in R2).
12. **Real-device matrix** (`PLAN.md` §9.3): Chrome and Edge on Windows with and without a discrete GPU, Chrome on macOS, Safari on macOS and iOS, Firefox desktop, Chrome on a mid-range Android. For each: speak a sentence on the default model, download WAV and MP3, run the arena once, and confirm the self-check chooses a working backend. Record the results in `data/devices/` (the device guide on `/arena/` fills from it).
13. **Screen reader pass** (VoiceOver and NVDA): tool page generate, play, download; arena vote. Not covered by the automated tests.
14. **Launch posts** (`docs/SEO.md` §13), each with a real finding from `data/`: Show HN, r/LocalLLaMA, r/TextToSpeech, r/opensource, Product Hunt; ask each model's maintainers about a README link; publish the CC-BY data on Hugging Face and Kaggle.
15. **Delete** the throwaway `opentts-ci` branch in the test repository.

## C. After the gates are green

Submit the sitemap, ping IndexNow, publish the launch posts, and start the monthly routine of `docs/SEO.md` §15. Ads stay off until the owner decides (`docs/ADS.md` §8).
