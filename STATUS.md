# Status

Progress tracker for `docs/BUILD.md`. Each session: do the first unchecked step, tick it, add a one-line note (date · commit · anything surprising or decided), commit and push.

## Planning (done)
- [x] Research and plan: `PLAN.md`, `SITE-PLAN.md` (2026-12-10)
- [x] Design, SEO, ads and build specs: `docs/DESIGN.md`, `docs/SEO.md`, `docs/ADS.md`, `docs/BUILD.md` (2026-12-10)
- [x] Arena replaces leaderboard at `/arena/` (2026-12-10; `docs/DESIGN.md` §6.4, `SITE-PLAN.md` §3.6)

## Open owner decisions (see `PLAN.md` §16)
- [x] Name and domain: OpenTTS, opentts.app (2026-12-10). Still to do by owner: register the domain; trademark search before launch
- [x] Pocket TTS: include with safeguards (`PLAN.md` §16.12); owner still to paste the full Hugging Face gate text before step 10g
- [ ] Native reviewers for de/es/pt/fr
- [ ] Ad network choice (only when switching ads on)

## Build steps
- [x] 1. Name and domain config (`src/site.config.ts`) (2026-12-11)
- [x] 2. Scaffold and CI (2026-12-11; CI workflow not yet run on GitHub)
- [x] 3. Design tokens, fonts, themes (2026-12-11)
- [ ] 4. Layouts and component library (`/_dev/`)
- [ ] 5. Registry and checks
- [ ] 6. Core engine layer with fake engine
- [ ] 7. Tool UI (all states)
- [ ] 8. Voice Field and fallbacks
- [ ] 9. Word timing and highlight
- [ ] 10a. Spike + adapter: Supertonic 3
- [ ] 10b. Spike: sherpa-onnx runtime model loading
- [ ] 10c. Spike + adapter: Kokoro
- [ ] 10d. Spike + adapter: KittenTTS 2
- [ ] 10e. Spike + adapter: Phonon 31m
- [ ] 10f. Spike + adapter: Piper voices
- [ ] 10g. Spike + adapter: Pocket TTS
- [ ] 10h. Spike + adapter: eSpeak NG
- [ ] 11. Backend (votes, run reports)
- [ ] 12a. Samples
- [ ] 12b. Speed lab
- [ ] 12c. Accuracy lab
- [ ] 12d. Tricky text
- [ ] 12e. Voice measurements
- [ ] 12f. License audit
- [ ] 12g. Seed listening panel
- [ ] 13. Pages (home · localized · models · voices · languages · arena · licenses · 5 tools · trust pages)
- [ ] 14. SEO implementation
- [ ] 15. Ads readiness
- [ ] 16. Analytics and search tools
- [ ] 17. Performance hardening
- [ ] 18. Accessibility hardening
- [ ] 19. Privacy and security
- [ ] 20. Content and translation review
- [ ] 21. Deploy infrastructure
- [ ] 22. Launch
- [ ] 23. After launch (recurring) / ads switch-on

## Notes
<!-- newest first: YYYY-MM-DD · step · commit · note -->
- 2026-12-11 · step 2 · see git log · Scaffold done. Decisions: **TypeScript pinned to 6.x** (typescript-eslint and Astro check do not support TS 7 yet; revisit later). Astro 7 `preview` daemonizes, so Playwright starts it with `--ignore-lock`. Playwright uses `/opt/pw-browsers/chromium` via `executablePath` (version 1.66 vs pre-installed build, works). `wrangler.jsonc` has `main: worker/index.ts` (501 stub until step 11) and `run_worker_first: ["/api/*"]`; `wrangler deploy --dry-run` passes. Brand-literal grep test added (`tests/unit/no-brand-literals.test.ts`). Stub `/` and `/404` pages only. Local: lint, check, unit, build, e2e, axe all pass. **Not verified:** GitHub Actions run (needs a push to see it; `ci.yml` installs Chromium with `--with-deps`, and the config only uses the local Chromium path when it exists).
- 2026-12-11 · step 1 · see git log · `src/site.config.ts` created. Decisions: `R2_BASE` derived as `https://models.${DOMAIN}` (matches BUILD step 21); added `DEFAULT_LOCALE` and a `Locale` type. The "no literal brand/domain" grep test can't exist until the scaffold (step 2): add it then, excluding `src/site.config.ts`.
