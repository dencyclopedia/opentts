# Preview samples

Rendered by `scripts/render-samples.ts` through the real engines in headless Chromium (WASM, single thread), three shared sentences per language (`sentences.json`) per shown voice, in the voice's own language (Supertonic: English for all ten voices, plus the ten languages with a page of their own: sentence 1 for all ten voices, all three for F1 and M1; the model speaks 31 languages). MP3 by LAME (VBR quality 2) via `src/core/audio/mp3.ts`, uploaded to the models bucket under `samples/<model>/<voice>/<n>.mp3`. `manifest.json` lists every clip with size, SHA-256, duration, real-time factor under load (three engines in parallel: **not** a speed measurement, see `data/speed/`) and the audio self-check result; `peaks/<model>.json` holds 64 waveform peaks (0 to 100) per clip. Registry `voices[].sample` points at clip 1. Only voices that are not hidden are rendered.

- Sample size: 839 clips (233 voices × 3, plus 140 clips of Supertonic in ten other languages); every clip passed the self-check.
- Clips whose name ends in `-r2` were rendered again on 2026-12-22 (KittenTTS 2 Nano English, after its phonemes were corrected) and ship with the site under `public/models/`; the Worker serves them when the bucket has no such file.
- One clip per voice was transcribed on 2026-12-23 with Whisper `small` (239 clips): all voices are intelligible to the recogniser except eSpeak NG in French and Hindi (character error 0.38 and 0.47); most others are below 0.1.
- **Not done:** no human has listened to these clips yet. Pronunciation quality, especially for non-English voices, is unverified.
- Arena quick-battle clips (about 30 sentences per language for the best three voices per model) wait for the listening data they depend on (step 12g and the arena page in step 13).
