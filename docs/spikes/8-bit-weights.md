# Spike: weights stored as 8-bit integers

Question (owner, 2026-12-23): Supertonic went from 398 to 103 MB without a measurable loss. Can every model get the same treatment?

## Method

`scripts/quantize-weights.py` stores each large weight as int8 with one scale per channel, followed by Cast and Mul nodes. ONNX Runtime folds those nodes while it loads the model, so the arithmetic, the speed and the memory in use are those of the original file. Only the download shrinks. This is not the usual "quantized model" with integer kernels.

## Result per model

| Model | Before | Now | Decision |
| --- | --- | --- | --- |
| Supertonic 3 | 398 MB | 103 MB | shipped (`supertonic-3.md`) |
| Piper, nine voices | 63 MB each | 16.6 to 16.9 MB each | shipped |
| Kokoro, graphics card file | 325.5 MB | 82.9 MB, in four parts | shipped |
| Pocket TTS, text conditioner and audio decoder | 16.4 + 22.7 MB | 4.1 + 10.7 MB (the set: 125 to 101 MB) | shipped; its two large files already were 8-bit upstream |
| Kokoro, processor file | 92.4 MB | 83 MB | left alone: already 8-bit, not worth changing |
| KittenTTS 2 Nano and Mini, Phonon | – | – | already 8-bit upstream |
| eSpeak NG | – | – | no neural weights |

## Quality

Share of words a speech recogniser (Whisper large-v3-turbo) wrote down differently, original against 8-bit copy, same sentences and settings. Eight sentences per row, five for Kokoro in Italian. Signal to noise of the weights: 36 to 45 dB.

| Voice | Original | 8-bit |
| --- | --- | --- |
| Piper de thorsten | 0.6 % | 1.3 % |
| Piper en-GB alba | 4.5 % | 4.0 % |
| Piper en-GB cori | 3.5 % | 3.5 % |
| Piper en-US ljspeech | 4.5 % | 4.5 % |
| Piper es davefx | 2.1 % | 1.0 % |
| Piper fr siwis | 5.8 % | 5.8 % |
| Piper it paola | 2.8 % | 3.8 % |
| Piper pt faber | 6.0 % | 6.0 % |
| Piper ru denis | 8.0 % | 8.0 % |
| Kokoro en | 6.2 % | 5.2 % |
| Kokoro es | 2.3 % | 1.6 % |
| Kokoro fr | 4.4 % | 5.3 % |
| Kokoro it | 9.8 % | 9.8 % |

The differences are one word up or down, in both directions. With this few sentences the test would catch a clear loss, not a subtle one.

## Not verified

- Nobody has compared the two by ear.
- Pocket TTS: loads, speaks and passes the audio self-check in a browser; no before/after recogniser run.
- No real graphics card was available. See "Kokoro on a graphics card" in the dated note of `STATUS.md`. The app checks the first audio of every graphics card run and falls back to the processor when it is broken.

## Hosting

The files ship with the site in `public/models/` (static assets, at most 25 MiB each, so Kokoro's is cut into parts that `src/core/parts.ts` joins). The Worker serves them when the bucket has no such file. After a successful download the adapters remove the old full-size copy from the visitor's cache.
