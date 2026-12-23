# Spike: Supertonic 3

Pinned revision `3cadd1ee6394adea1bd021217a0e650ede09a323` of `Supertone/supertonic-3` (2026-12-11).

## Decision

**Ship** (registry status stays `hidden` until the weights are on the models bucket and the browser matrix below is run).

## Licensing

- [x] Code licence: sample code is MIT (© Supertone Inc.). We ported it (`src/engines/supertonic/`); credit in `NOTICE.md`.
- [x] Weights licence: BigScience OpenRAIL-M (model card `license: openrail`; `LICENSE` in the revision read in full).
- [x] Voices: ten preset style files (F1–F5, M1–M5) under the same licence; no separate voice licence.
- [x] Commercial use and ads: allowed. Output: the licensor claims no rights. Attribution text: none required beyond keeping notices ("Copyright (c) 2026 Supertone Inc.").
- [x] Use restrictions (Attachment A): no unlawful use; no exploiting or harming minors; no verifiably false information to harm; no personal data to harm; no defamation or harassment; no impersonation or deepfakes without consent; no fully automated decisions that adversely affect legal rights; others as listed in the file. Any distribution must carry them as an enforceable provision (§4a), give recipients the licence (§4b), mark modified files (§4c), keep notices (§4d).
- [x] Redistribution from our storage: allowed under those conditions. We serve our 8-bit version of the four models and say so in `NOTICE.md` and on the model page (§4c); everything else is unmodified. **To do before launch:** show the restrictions on the licenses page and in the terms (wording for counsel). §7 lets the licensor restrict or update remotely and asks for "reasonable efforts" to use the latest version: the upstream repo is archived, so we pin.
- [x] GPL-3.0 compatibility of our code: ONNX Runtime Web is MIT; the port is MIT. The weights are data, not linked code.

## Technical

- Runtime: ONNX Runtime Web 1.31.1 (MIT), self-hosted `.wasm`/`.mjs` (no CDN), `numThreads = 1`, no cross-origin isolation.
- Four fp32 ONNX models (duration predictor 3.7 MB, text encoder 36.4 MB, vector estimator 256.5 MB, vocoder 101.4 MB) + `tts.json` + `unicode_indexer.json`: **about 398 MB** upstream. Since 2026-12-23 we ship our own 8-bit weights instead (**about 103 MB**, see below). Each voice style is about 0.29 MB, fetched on first use.
- No phonemizer: text goes in as characters (31 languages, language tag per call).
- Max input per call 300 characters (120 for Korean and Japanese): the shared chunker splits to that.
- Output 44.1 kHz mono, peak 0.38 on the test sentence, no clipping.
- Speed 0.8 to 1.3, quality steps 2 to 16 (flow-matching iterations).

## Measured here (Node 22, ORT Web WASM, single thread, 4 shared vCPUs, cloud container)

Text: two sentences, 6.6 s of audio, voice F1, English.

| Steps | Real-time factor (time / audio) |
| ----- | ------------------------------- |
| 8     | 1.46 (first run 4.46, cold)     |
| 4     | 0.81                            |
| 2     | 0.49                            |

- Model load (from memory, no download): 2.5 s. Time to first chunk at 8 steps: 4.3 s. Peak resident memory about 1.75 GB (process, includes the Node and test harness).
- Self-check passes (spectral flatness 0.007, rms 0.048, no NaN).
- A listening check by a person has **not** been done. Default quality steps is 5; adjust after listening.

## Measured in a real browser (headless Chromium, WASM, single thread, same container)

`tests/e2e/supertonic.spec.ts`: model load from local files 3.8 s; 5.2 s of audio at 3 steps took 2.8 s (RTF 0.53), first chunk 2.8 s. Self-check passes. Every request in the run was a same-origin GET with no text in the URL or body (privacy assertion).

## Hosting

The 16 files (4 models, 2 configs, 10 voice styles) and the ONNX Runtime wasm/mjs files (WASM and WebGPU builds) are in the R2 bucket `opentts-models` and served by the site Worker at `/models/…` (same origin). Verified from the live preview: every file matches its size and SHA-256, range requests return 206. The custom domain `models.opentts.app` is not attached yet; `MODELS_BASE()` in `src/site.config.ts` switches over then.

## 8-bit weights (2026-12-23)

Upstream publishes no smaller files, and Arabic, Japanese and Korean had to start with 399 MB. `scripts/quantize-supertonic.py` stores every large weight as 8-bit integers with one scale per channel, plus `Cast` and `Mul` nodes that ONNX Runtime folds back into floats when it opens the file. So the arithmetic, the speed and the memory while speaking stay as before; only the download shrinks: duration predictor 1.2 MB, text encoder 9.7, vector estimator 65.7 (three parts, because one static asset may have at most 25 MiB; the adapter joins them), vocoder 25.8.

Compared with the original on the same FLEURS sentences, seeds and voice, heard by the recogniser of the language tests (share misheard, original / 8-bit; characters for Japanese and Korean, words elsewhere):

| Language | Sentences | Original | 8-bit |
| --- | --- | --- | --- |
| Japanese | 10 | 3.5% | 3.4% |
| Korean | 10 | 1.7% | 1.3% |
| Arabic | 10 | 9.3% | 6.9% |
| Spanish | 4 | 0% | 0% |
| French | 4 | 3.8% | 2.9% |
| German | 4 | 0% | 0% |
| Portuguese | 4 | 5.4% | 8.0% |
| Italian | 4 | 1.0% | 0% |
| Russian | 4 | 0% | 0% |
| Hindi | 4 | 18.0% | 16.6% |

The differences go both ways and are too small for this many sentences to mean anything. Clip length differs by about 0.4%. Time to speak 931 s of audio on the processor: 194.3 s and 193.9 s.

The files are in `public/models/supertonic-3/` and ship with the site; the Worker serves them when the bucket has no such file. After loading them the adapter removes the old 398 MB from the visitor's cache.

## Not yet verified [Unverified]

- WebGPU path (no GPU in the container) including the self-check fallback.
- Real browsers: Chrome WebGPU, Safari, Firefox (Chromium WASM is done).
- Low-end laptop, Android and iPhone timings; peak memory in a real tab (a 398 MB download plus ORT sessions may be too much for phones: consider `minMemoryMB` once measured).
- Our 8-bit weights on WebGPU (they are expanded to fp32 when the session is built, so the kernels are the same as before).

## What was built

`src/engines/supertonic/{text,pipeline,adapter,manifest,supertonic.worker,index}.ts`, `tests/unit/supertonic.test.ts` (text front end, pipeline order and trimming, adapter requests carry no text, integrity guard), `tests/spike/supertonic.spike.ts` (real-weights run, manual: `pnpm exec vitest run --config vitest.spike.config.ts`), `scripts/fetch-models.ts` (verify local files against the manifest).
