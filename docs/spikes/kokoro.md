# Spike: Kokoro 82M v1.0

Weights: `onnx-community/Kokoro-82M-v1.0-ONNX` at `1939ad2a8e416c0acfeecc08a694d14ef25f2231` (2026-12-11). Original model `hexgrad/Kokoro-82M` at `f3ff3571791e39611d31c381e3a41a3af07b4987`.

## Decision

**Ship** (registry status stays `hidden` until the browser matrix is run and a person has listened).

## Licensing

- [x] Weights licence: Apache-2.0 (model card `license: apache-2.0`). Code: `kokoro-js` Apache-2.0 (read from the npm package's LICENSE).
- [x] Voices: the 54 voice files are part of the same repository and licence; no separate voice licence. (Upstream's training-data notes are in the original model card: [Verify] before launch that nothing there restricts use.)
- [x] Commercial use and ads allowed; attribution: "Kokoro-82M by hexgrad, Apache-2.0".
- [x] Redistribution from our storage allowed (Apache-2.0); keep the licence text.
- [x] Phonemizer: eSpeak NG via the `phonemizer` npm package (Apache-2.0 wrapper, GPL-3.0 eSpeak NG inside). Compatible with our GPL-3.0 project; recorded in `NOTICE.md`.

## Technical

- Runtime: ONNX Runtime Web 1.31.1 (self-hosted), single thread, no cross-origin isolation. We call the ONNX model directly (inputs `input_ids` int64, `style` float32 [1,256], `speed` float32; output `waveform`), not Transformers.js, so nothing contacts Hugging Face from the browser.
- Variants hosted: fp32 with its weights stored as 8-bit integers (82.9 MB, 325.5 MB upstream; `docs/spikes/8-bit-weights.md`) for WebGPU and int8 (92.4 MB) for WASM; tokenizer 3.5 KB; 54 voices of 0.52 MB each, fetched on first use. fp16 and other variants exist upstream and are not shipped.
- Front end: tidy-up, then eSpeak NG phonemes (`en-us` and `en` only: the `phonemizer` package bundles English data; the other languages wait for the multilingual eSpeak NG build in step 10h), fix-ups as in `kokoro-js`, then characters to ids with the model's vocabulary (unknown characters dropped), at most 510 ids per call. All non-English voices (e, f, h, i, p, j, z; 26 of 54) are hidden in the registry for now; Japanese and Mandarin also need their own G2P.
- Sample rate 24 kHz mono. Input limit per call: the shared chunker splits at 300 characters.

## Measured (headless Chromium, WASM int8, single thread, 4 shared vCPUs)

`tests/e2e/kokoro.spec.ts`: model load 1.7 s from local files (includes phonemizer); 4.8 s of audio generated in 5.2 s (real-time factor 1.07), one chunk. Self-check passes. Every request in the run was a same-origin GET without the text. On this CPU, int8 WASM is about as fast as real time: expect slow devices to stutter; WebGPU fp32 is the intended fast path.

## Hosting

All 57 files are in the bucket `opentts-models` (R2 checked the SHA-256 on each upload) and served at `/models/kokoro-82m/<revision>/…`. A run against the live preview (voice `bf_emma`, WASM int8) loaded in 8 s and spoke 3.0 s of audio at RTF 1.24 with only same-origin requests.

## Not yet verified [Unverified]

- WebGPU fp32 path and its self-check fallback; Safari; Firefox; phones; low-end CPUs; peak memory in a tab.
- Listening check (all 28 English voices at least by sample); non-English voices (es, fr, hi, it, pt) quality: upstream warns it may be limited by G2P.



## Update: multilingual front end (step 10h)

The `phonemizer` package is replaced by our own eSpeak NG build (`docs/spikes/espeak-ng.md`). Voices e, f, h, i and p now run (`tests/e2e/multilingual.spec.ts`, self-check passes, RTF 1.2 to 1.4 on WASM int8) and are no longer hidden; [Unverified] by native listeners. British English uses eSpeak voice `en-gb`. Japanese (j) and Mandarin (z) stay hidden: they need a separate G2P.

## Update: where the wait before the first sound goes (2026-12-13)

Measured in real Chromium (processor path, int8 model, cached files, scratch script; headless build has no WebGPU):

- Loading on a page whose files are already cached: files read about 0.1 s, eSpeak and runtime about 0.02 s, ONNX session about 1.0 s. Total about 1.1 s. First visit adds the download.
- The long wait on the status line is the first sentence being made, not the model being prepared: about 75 ms per character, so a 46-character sentence took 3.5 s and a 150-character one about 10 s (real-time factor about 1.1).
- `graphOptimizationLevel` `all`, `extended` and `basic` gave the same session time (1.02 s) and the same speed; no change made.
- Fix: `chunkText` has `firstMaxChars` (`FIRST_CHUNK_CHARS` = 70, `FIRST_CHUNK_CHARS_SLOW` = 45 for Kitten Mini), used by every synthesising engine, which cuts only the first chunk at a clause so playback starts sooner. Same 150-character first sentence, time to first sound before then after: Kokoro 10.7 to 5.6 s, Kitten Nano 4.5 to 3.3, Kitten Mini 17.6 to 8.4, Supertonic 9.0 to 5.0, Pocket 10.9 to 5.2, Phonon 4.0 to 2.2, Piper 3.6 to 2.7; total generation time unchanged. Loading a cached model: 0.1 s (Piper) to 2.2 s (Kitten Mini).
- Not built: a shared worker to keep the session alive across pages. Preparation is only 0.1 to 2.2 s across engines, so it could save at most that, against the risk of ONNX Runtime inside a shared worker [Unverified].
