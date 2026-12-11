# Preview samples

Rendered by `scripts/render-samples.ts` through the real engines in headless Chromium (WASM, single thread), three shared sentences per language (`sentences.json`) per shown voice, in the voice's own language (Supertonic: English only, although it speaks 31 languages). MP3 by LAME (VBR quality 2) via `src/core/audio/mp3.ts`, uploaded to the models bucket under `samples/<model>/<voice>/<n>.mp3`. `manifest.json` lists every clip with size, SHA-256, duration, real-time factor under load (three engines in parallel: **not** a speed measurement, see `data/speed/`) and the audio self-check result; `peaks/<model>.json` holds 64 waveform peaks (0 to 100) per clip. Registry `voices[].sample` points at clip 1. Only voices that are not hidden are rendered.

- Sample size: 393 clips (131 voices × 3); every clip passed the self-check.
- **Not done:** no human has listened to these clips yet. Pronunciation quality, especially for non-English voices, is unverified.
- Arena quick-battle clips (about 30 sentences per language for the best three voices per model) wait for the listening data they depend on (step 12g and the arena page in step 13).
