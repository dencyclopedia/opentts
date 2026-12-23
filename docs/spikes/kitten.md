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

## Fixed 2026-12-22: Nano English phonemes

Published Nano English clips were transcribed with Whisper small.en: every voice mispronounced plain words ("fox", "lazy", "down"). Cause: Nano's English model was trained on misaki's notation (A I O W Y for diphthongs, ʧ ʤ, əɹ, ɜɹ, T for the flap, no length marks) and we fed it eSpeak's. `toMisaki()` in `src/engines/kitten/text.ts` rewrites the eSpeak output. 25 lines, three voices, word error without number normalisation of the transcript: 0.51 before, 0.18 after (diphthongs and affricates alone: 0.25). The other Nano languages and all of Mini were trained on eSpeak's symbols and transcribe cleanly as they are (Mini English with the same rewrite is no better: 0.245 against 0.253), so they are unchanged. The audio self-check cannot find this kind of fault: it only tells speech from noise and silence.

A second fault found while re-rendering: about one run in a few hundred returns non-finite samples from some point on, heard as silence. It is random (the model draws noise on every run), so the adapter checks each chunk and runs it again, at most three times.

## Not yet verified [Unverified]

- Listening check; names and rare words in English (no vendor dictionary); the other seven languages (need the multilingual eSpeak NG build).
- Safari, Firefox, phones, low-end CPUs, memory with several languages loaded.
- WebGPU: not applicable for the shipped ONNX graphs (CPU build; `device.webgpu` is `unsupported`).


## Update: multilingual front end (step 10h)

All eight languages now phonemize through our eSpeak NG build and pass the audio self-check in a real browser (`tests/e2e/multilingual.spec.ts`, RTF 0.7 to 1.1 on WASM); their voices are no longer hidden. [Unverified] by native listeners. The Node spike script was removed (the browser e2e replaces it).


## KittenTTS 2 Mini

`KittenML/kitten-tts-2-mini`, revision `8e89ae2a718ee4bb893c67d67657e520e6112faf`, Apache-2.0 (model card and the `kittenml` wheel metadata).

- **Files.** One int8 model for every language (`kitten_tts_2_mini.onnx`, 82,711,386 bytes), `vocab.json` (1,324 bytes, differs from Nano's: adds ʉ and four arrow marks) and one voice pack per language (`voices_<lang>.npz`, 1.0 to 6.8 MB). An int4 model (47.5 MB) exists; not shipped. Inputs and outputs are identical to Nano (`input_ids`, `style`, `speed` to `waveform`, `durations`), so the same adapter runs both; the adapter takes a `variant` and keeps one session for all languages with Mini.
- **Download.** First use is about 89 MB (model, vocabulary, English pack); another language adds its voice pack only.
- **Languages shipped.** en, de, es, it, pt, ru, hi, fr and, new compared with Nano, da, fi, nl, sv, sw, tr, ko: 68 voices. Japanese is not shipped: the vendor front end for it is misaki, which has no browser build here.
- **Front end.** eSpeak NG (our own build) for every language, as for Nano. Seven dictionaries were added to the existing runtime folder (da, fi, ko, nl, sv, sw, tr; compiled from the pinned eSpeak NG revision). Vendor v2 clean-up read from the `kittenml` 0.9.9 wheel (read, not run) is applied for Mini only: thin space and tab to space, « » ‘ ’ ' ~ · # removed, `؟` to `?`, ASCII g to ɡ; Hindi: danda to a full stop before eSpeak, `r.h` to ɽʰ and in-word `r.` to ɽ after it. Korean uses eSpeak in the vendor's code too (its misaki Korean path is unusable).
- **Not shown.** The English-character voices that the vendor's German, Spanish, Italian, Portuguese and Russian packs also contain (the model card says English voices speak those languages) are not listed until a listener has checked them.
- **Same caveat as Nano.** English goes through eSpeak NG, not the vendor's misaki, CMUdict and BART path, so some English words may be phonemized differently from the training data. [Unverified] by native listeners in every language.
