# Spike: eSpeak NG (WebAssembly)

Source: `espeak-ng/espeak-ng` at `5790a03d44774e3dcc7f6c4bff81ed2e663cece4` (2026-12-11), GPL-3.0-or-later, built by us.

## Decision

- **Ship our own build.** The `phonemizer` npm package bundled English data only (8 English variants), so it could not serve Kokoro, Kitten or Piper in other languages. It is removed from the dependencies.
- The same module is two things: the **phonemizer** for Kokoro and Kitten (and later Piper), and a **speech engine** (`espeak-ng`, formant voice) for the robot voice tool and as a labelled fallback. Registry status of the engine stays `hidden` until the robot voice page exists and the browser matrix is run.

## Build (`scripts/build-espeak.sh`, reproducible)

- Emscripten 3.1.6 (`apt install emscripten`), CMake. A native build compiles the dictionaries; the WebAssembly build links `libespeak-ng.a` and `libucd.a` with `vendor/espeak/wrapper.c` (a 70-line C layer: `ph_init`, `ph_voice`, `ph_text` for IPA per clause, `ph_speak` for 16-bit PCM). No audio output, no mbrola, no speech player, single thread, no cross-origin isolation.
- Output: `vendor/espeak/espeak.mjs` (75 KB glue, committed, bundled into the worker) and `.models/espeak-ng/<rev>/` uploaded to the models bucket under `runtime/espeak-ng-<12 hex>/`:
  `espeak.wasm` 0.39 MB, `base.pack` 0.82 MB (phoneme tables, intonations, voice and language definitions; our own pack format, see `scripts/pack-espeak-data.ts`), and one dictionary per language: de 85 KB, en 182 KB, es 67 KB, fr 81 KB, hi 124 KB, it 172 KB, pt 93 KB, ru 9.2 MB (loaded only when a Russian voice is used).
- Files are fetched through `ModelStore` (size and SHA-256 checked, Cache Storage) and written into the module's in-memory file system. The page makes no request to any third party.
- Other eSpeak languages: add the dictionary name to `DICTS` in `scripts/pack-espeak-data.ts` and the voice name in `ESPEAK_DICT`, rebuild the pack. All 120 dictionaries are 31 MB in total.

## Measured (headless Chromium)

- Phonemes for en-US, en-GB, de, es, fr, hi, it, pt-BR and ru match the native `espeak-ng --ipa -q` output for the cases compared (en-US, de, fr, ru, es) and are plausible for the rest (`tests/e2e/espeak.spec.ts`).
- Speech: 4.1 s of audio in 45 ms (real-time factor 0.011), 22.05 kHz (`tests/e2e/espeak-speech.spec.ts`, with the privacy assertion).
- Kokoro e/f/h/i/p and all eight Kitten languages now run and pass the audio self-check (`tests/e2e/multilingual.spec.ts`): Kokoro RTF 1.2 to 1.4, Kitten RTF 0.7 to 1.1 on WASM. Their voices are shown in the registry; [Unverified] by a native listener.

## Notes

- Voice names the library does not know by that name are mapped: `fr-fr` to `fr`, `en-gb` to `en`.
- eSpeak NG is GPL-3.0-or-later: compatible with the project licence (GPL-3.0). The corresponding source is the pinned upstream commit plus `vendor/espeak/wrapper.c` and `scripts/build-espeak.sh`; link both from `/licenses/`.
- Open: Safari and Firefox, listening checks, the five more languages Piper may need (add dictionaries then).
