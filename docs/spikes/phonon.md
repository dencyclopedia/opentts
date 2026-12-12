# Spike: Phonon 31m (English)

Weights: `gradium/phonon-31m-en` at `0a1604157a6c659480e779361a61f809451d0d49`; voices: `gradium/phonon-voices` at `bedb08b99d9e5470eb17fc0005b0049c7e54f748` (2026-12-11).

## Decision

- **Ship the English 31m model on CPU/WASM** (registry status stays `hidden` until the browser matrix is run and a person has listened). It runs through the `phonon-tts` npm package (v0.8.5, MIT or Apache-2.0): Rust compiled to WebAssembly, plus a WebGPU path.
- **The 40m models stay excluded** (CC BY-NC).
- **All 37 English voices are listed (2026-12-12).** The 12 "characters" voices (Captain Silas Blackwater, Morwenna of the Deep, ...) were held back for licence and likeness. The voices repository (`gradium/phonon-voices`, `license: apache-2.0`) says they are "English character voices made with Gradium Voice Design", i.e. generated from a text description, and `voices.jsonl` holds each description (fictional archetypes, no real person named). So the licence is the repository's Apache-2.0 and there is no likeness of a real person. Two names come from public-domain fairy tales ("The Snow Queen", "Fairy Godmother"). Clips for all 12 pass the audio self-check and a Whisper `small.en` check (36 clips, word error 0.0); [Unverified] by a human listener.

## How it is wired

- The package starts its own worker. We start it from inside our engine worker (nested workers work in Chromium; [Unverified] in Safari and Firefox).
- Privacy: omitting `model` would fetch from Hugging Face, so the adapter always passes explicit URLs. Our `ModelStore` downloads each file from our own origin, checks size and SHA-256, and hands blob URLs to the package (`cache: false`); each voice goes in through `addVoice(name, ArrayBuffer)` on first use. The two `.wasm` files (5.2 MB each) are served from `/models/runtime/phonon-tts-0.8.5/`; the build drops them from `dist` (Workers asset limit).
- One thread (no cross-origin isolation). 24 kHz output, 80 ms chunks, collected per text chunk (max 300 characters).
- **No word timing.** The package does not expose alignment, so the estimated timing is used (the plan's "use its word timings" is not possible).
- Voice ids are opaque (`NbpkqMVS3CJeq2j8`); names, locale, gender and descriptions come from `voices.jsonl`.

## Measured (headless Chromium, WASM, 4 shared vCPUs)

`tests/e2e/phonon.spec.ts`: 4.3 s of audio in 2.0 s (real-time factor 0.47), load 0.7 s from local files. Every request was a same-origin GET without the text.

## Open

- WebGPU path, Safari, Firefox, phones: not run here.
- Listening check; voice licences for the character voices [Verify].
