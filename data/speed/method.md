# Speed lab

Measured 2026-12-11 on headless Chromium on a shared cloud VM (4 cores, 16 GB, Intel(R) Xeon(R) Processor).

- One engine at a time, headless Chromium, ONNX Runtime Web or the engine's own WASM, **single thread** (the site is not cross-origin isolated). Files come from a local server, so download time is excluded; `loadMs` is model parse and session creation only.
- Text: two English sentences (about 18 words). 3 runs per model in fresh pages; the table holds medians. Real-time factor = generation time / audio length (below 1 is faster than real time).
- Piper downloads and builds the voice session on the first sentence, so its time to first audio includes that (its `loadMs` is only the eSpeak data and the runtime).
- One representative English voice per model; voices of one model run at about the same speed.
- **Not measured:** WebGPU (no GPU here), Safari, Firefox, phones, low-end laptops. Those cells stay empty on the site until measured on real devices. Do not extrapolate these numbers to other CPUs: this is one device class (a shared server CPU).
- Sample size: 3 runs per cell. Self-check = the audio self-check in `src/core/selfcheck.ts`.
