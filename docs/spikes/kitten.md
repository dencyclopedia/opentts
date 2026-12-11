# Spike: KittenTTS 2 (Nano first)

Weights: `KittenML/kitten-tts-2-nano` at `0843ae614780b04e4260c91b601e374c4b81250d` (2026-12-11).

## Decision

- **Nano, English: ship** (registry status stays `hidden` until the browser matrix is run and a person has listened). It runs in a browser on ONNX Runtime Web WASM and passes the audio self-check.
- **Nano, other 7 languages: built, hidden.** They wait for a multilingual eSpeak NG build (BUILD.md step 10h): the `phonemizer` npm package we use bundles English data only (`list_voices()` lists 8 English variants). The adapter already loads a language's model and voices on demand, so enabling a language is a registry change once phonemes exist.
- **Pico: not built.** Same architecture and front end as Nano, smaller models; add after Nano is listened to.
- **Mini: not built.** One 82M model for 16 languages with "phonemizer v2" (`fold_extra`) and misaki for Japanese and Korean; revisit with the multilingual eSpeak NG build.
- **The 1.7B `kitten-tts-2` is excluded** (Stellon Labs Community License).

## Licensing

- [x] Models, voice packs and bundled G2P files: Apache-2.0 (each model card `license: apache-2.0`). The `kittenml` Python package is Apache-2.0 (read in its wheel's metadata); we use none of its code, only read it to learn the input and output format and the front end.
- [x] Commercial use and ads allowed; attribution "KittenTTS 2 Nano by KittenML (Stellon Labs), Apache-2.0".
- [x] Redistribution from our storage allowed (Apache-2.0).
- [x] Voices: part of the same repository and licence. The voice names are English first names; the card describes characters ("Somber historian"), not real people [Verify] nothing there needs a consent statement.

## Technical

- Model inputs `input_ids` (int64), `style` float32 [1,256], `speed` float32 [1]; outputs `waveform` and `durations` (per token). Style row `min(tokens - 1, 509)` of the voice's `[510, 256]` pack. Tokens: `[0] + ids + [10] + [0]`. The durations are used to cut the silence at the ends, as the vendor's package does. Sample rate 24 kHz.
- Weights per language: int8 ONNX 17.4 MB (int4 8.8 MB exists, not shipped), voice pack 1.6 to 5.2 MB (`.npz`, parsed in the browser by `src/engines/kitten/npz.ts`), vocabulary 1.3 KB. English loads with the engine (about 22.6 MB); another language downloads on first use.
- 37 voices: en 10, de 4, es 4, it 4, pt 4, ru 4, hi 4, fr 3 (`config.json`).
- **Front end differs from the vendor's.** The vendor uses misaki's lexicon, CMUdict and a small BART G2P for unknown English words, and eSpeak NG for other languages. We use eSpeak NG for English too (with the Kokoro fix-ups, because the vocabulary is the same IPA set). English phonemes can therefore differ from the training data for some words; the effect on quality needs a listening check. If it is poor, port the English G2P (the BART weights are `safetensors`, 3 MB, no ONNX export is published).

## Measured (headless Chromium, WASM int8, single thread, 4 shared vCPUs)

`tests/e2e/kitten.spec.ts`: English, voice `en-eleanor`: model, voices and phonemizer load in 2.3 s from local files; 5.1 s of audio generated in 1.7 s (real-time factor 0.34). Self-check passes (also in a Node run, flatness 0.004). Every request in the run was a same-origin GET without the text.

## Not yet verified [Unverified]

- Listening check; English G2P difference; the other seven languages (need the multilingual eSpeak NG build).
- Safari, Firefox, phones, low-end CPUs, memory with several languages loaded.
- WebGPU: not applicable for the shipped ONNX graphs (CPU build; `device.webgpu` is `unsupported`).


## Update: multilingual front end (step 10h)

All eight languages now phonemize through our eSpeak NG build and pass the audio self-check in a real browser (`tests/e2e/multilingual.spec.ts`, RTF 0.7 to 1.1 on WASM); their voices are no longer hidden. [Unverified] by native listeners. The Node spike script was removed (the browser e2e replaces it).
