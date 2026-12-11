# Notice

OpenTTS is licensed under the GNU General Public License v3.0 (see `LICENSE`).

Third-party licenses and attributions (dependencies, fonts, models, voices) are listed here. The full list is generated in step 19 of `docs/BUILD.md`; until then this file lists what has been added by hand.

## Fonts (SIL Open Font License 1.1)

Subset to Latin and Latin-Ext and served from `public/fonts/`. License texts are in the same folder.

- **Geist** and **Geist Mono**: Copyright 2024 The Geist Project Authors (`OFL-Geist.txt`, `OFL-Geist-Mono.txt`)
- **Instrument Serif**: Copyright 2022 The Instrument Serif Project Authors (`OFL-Instrument-Serif.txt`)

Subsetting was done with fonttools from the Fontsource packages `@fontsource-variable/geist`, `@fontsource-variable/geist-mono` and `@fontsource/instrument-serif`. The copyright notices declare no Reserved Font Name, so the subset files keep the original family names.

## Audio export

- **LAME** (MP3 encoder, LGPL-2.1+) via **wasm-media-encoders** (MIT wrapper). Loaded lazily only when a visitor exports MP3. LGPL is compatible with GPL-3.0.
- `tests/fixtures/speech-16k.wav` is a short speech clip synthesized locally with the flite voice from ffmpeg for the self-check tests; it contains no third-party recording.

## Visuals

- **three** (MIT) draws the Voice Field. It is loaded lazily and only on devices that qualify (`docs/DESIGN.md` §5.3).

## Supertonic 3 (model weights and inference code)
- Weights: © 2026 Supertone Inc., BigScience OpenRAIL-M. The licence text and its use-based restrictions are reproduced on the licenses page and passed on in the terms; the weights are served unmodified from our storage at the pinned revision.
- The text preprocessing and the inference loop in `src/engines/supertonic/` are a TypeScript port of Supertone's sample code (MIT, © Supertone Inc.).
- ONNX Runtime Web (MIT, © Microsoft) runs the models; its files are self-hosted.

## Kokoro 82M (model weights and inference code)
- Weights: Kokoro-82M by hexgrad, Apache-2.0, in the ONNX conversion `onnx-community/Kokoro-82M-v1.0-ONNX`, served unmodified at the pinned revision.
- The text clean-up rules and phoneme fix-ups in `src/engines/kokoro/text.ts` follow `kokoro-js` (Apache-2.0).
- Phonemes come from eSpeak NG through the `phonemizer` package (the package is Apache-2.0; eSpeak NG is GPL-3.0, compatible with this project's licence).

## KittenTTS 2 Nano
- Weights and voice packs: KittenML (Stellon Labs), Apache-2.0, served unmodified at the pinned revision. The model format and phoneme vocabulary were learned from the Apache-2.0 `kittenml` package; no code was copied.

## Phonon 31m
- Weights and voices: Gradium, Apache-2.0, served unmodified at the pinned revisions. Runtime: `phonon-tts` (MIT or Apache-2.0), including its WebAssembly files.

## eSpeak NG
- Built from https://github.com/espeak-ng/espeak-ng at commit 5790a03d4, GPL-3.0-or-later, with our wrapper (`vendor/espeak/wrapper.c`). Used as the phonemizer for Kokoro, Kitten and Piper, and as a formant speech engine.

## Piper voices
- Voice models from https://huggingface.co/rhasspy/piper-voices (pinned revision), each under the licence of its training dataset (public domain, CC0 or CC BY 4.0). Attribution per voice is listed in `registry/models.json` and on `/licenses/`. Includes voices derived from the NVIDIA Hi-Fi Multi-Speaker English TTS dataset (CC BY 4.0), the University of Edinburgh datasets (CC BY 4.0), LJ Speech (public domain) and Thorsten-Voice (CC0).
