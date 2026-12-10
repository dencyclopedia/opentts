# OpenTTS — Implementation Plan

**Working name:** OpenTTS (domain candidate: `opentts.app`)
**One line:** Every open-source text-to-speech model under one roof. Pick a model, pick a voice, tune the settings, hear it in your browser. Nothing is uploaded and nothing costs anything per use.
**Status of this document:** planning, written 2026-12-10. Nothing is built yet. The repository `dencyclopedia/opentts` is empty.

How to read the confidence tags used below:

- **[Verified]** I read it in the audiobook-tools source, or on a primary page, in this session.
- **[Search]** It came from a search snippet or a third-party page. Reasonable, but re-check before depending on it.
- **[Unverified]** From memory or inference. Treat as a hypothesis and test it.

---

## 1. What we are building

### 1.1 Product

A static website where a visitor can:

1. Choose a TTS **model** (Kokoro, Supertonic, KittenTTS, Pocket TTS, Piper voices, and more over time).
2. Choose a **voice** (and language, where the model supports several).
3. Adjust the **settings** that model exposes (speed, and others per model).
4. Type or paste text, press play, and hear it immediately, then download it as WAV or MP3.

All inference runs on the visitor's device (WebGPU, falling back to WASM). There is no inference server, so a visitor's usage costs us nothing. The only running costs are static hosting and storage of the model files.

### 1.2 Goals

- **Breadth:** the widest honest catalogue of open-source TTS that actually runs in a browser.
- **Zero marginal cost:** no GPUs, no per-request API bills, no server-side inference in the core product.
- **Privacy:** the text never leaves the device. This is a feature we can state plainly on the page.
- **Transparency:** every model shows its license, source, size, and what device it needs.
- **Extensibility:** adding a model means adding one adapter and one registry entry, not rewriting the app.

### 1.3 Non-goals (for now)

- Server-side or hosted inference in the core product.
- Voice cloning as a headline feature (some models support it; see 6.4 on the risks before exposing it).
- Models too heavy for a typical visitor's device. They may become an opt-in tier later, not a launch goal.
- Accounts, sync, or a back end of any kind.
- A paid API. Mentioned as a later option in section 14, not planned work.

### 1.4 Relationship to audiobook.tools

This is a **separate project and repository**, on purpose.

- audiobook.tools has a hard rule: no GPL code. [Verified: its `CLAUDE.md`]
- OpenTTS is planned as GPL-3.0 so that eSpeak NG and Piper become usable. See section 3.
- The two projects must not share code in either direction. Reading audiobook-tools to understand a pattern is fine. Copying its files into this repo is a licensing decision to make deliberately, with the owner's authority over both code bases (see 3.4).
- Linking between the two sites is fine.

---

## 2. What the existing Kokoro implementation teaches us

Source: `dencyclopedia/audiobook-tools`. I read `src/workers/kokoro.worker.ts`, `src/engine/kokoro-client.ts` and `src/engine/voices.ts`, and the project docs. I did **not** read `g2p.ts`, `voice-check.ts` or the UI islands in full. [Verified for the three files read]

Patterns worth reproducing (as design, with our own code):

| Pattern | What it does | Why it matters here |
|---|---|---|
| One Web Worker per engine, with a typed message protocol | `load`, `speak`, `phonemize`, `cancel`, replies `progress`, `loaded`, `chunk`, `done`, `error` | Becomes our generic adapter protocol |
| Streaming by chunk | Text is split into sentences; each chunk's audio is posted back as a transferable `Float32Array` (24 kHz mono) | Instant first audio; low memory |
| Cancellation | A `cancel` message; the worker stops after its current chunk | Needed for a responsive UI |
| Device selection | WebGPU (fp32) if an adapter exists, else WASM (q8) | Same for every ONNX engine |
| **GPU self-check** | After a WebGPU load, synthesize a test sentence and score the audio. If it is noise, discard the GPU model and restart on the CPU. The failure is remembered per model revision in `localStorage` so the next visit does not re-download a large GPU model | **Important and non-obvious.** Some GPUs/drivers produce noise. Every WebGPU engine here needs this |
| Worker replacement | If the GPU run is stuck, terminate the whole worker and start a CPU-only one (a hung GPU run can block a WASM model in the same worker) | Same |
| Pinned model revisions | Models load from Hugging Face at a pinned commit | Reproducibility; we go further and self-host (section 8) |
| Cache Storage for voice files | Small per-voice files cached in `caches` | Same |
| One job at a time, in order | Speech jobs are serialized | Same, per engine |

Things in that code that are **specific to Kokoro** and must not leak into the generic layer:

- The 510 × 256 voice "style table" and `min(tokens − 2, 509)` row selection.
- Voice blending by averaging style tables.
- The phonemizer and the 24 kHz sample rate (the sample rate must come from the adapter, not be assumed).

---

## 3. Licensing strategy

This section is orientation, **not legal advice**. Get a short review from a lawyer who knows open-source licensing before launch.

### 3.1 Decision

OpenTTS is released under **GPL-3.0** (not AGPL), as a fully open-source project.

Why:

- It unlocks eSpeak NG as a phonemizer, the maintained Piper engine (`piper1-gpl`, GPL-3.0-or-later per one source [Search]), and `kokoro-js` as-is.
- The stated purpose, "every open-source TTS under one roof", fits an open-source project naturally.
- GPL does not forbid ads or commercial use. [Search/General knowledge]

### 3.2 What GPL requires in practice

- JavaScript/WASM sent to the browser counts as distribution. If GPL code is combined with ours, the combined app's source must be available under GPL.
- Therefore: publish the source, ship a `LICENSE` file, keep license notices, and show a visible "Source" link and license notice on the site.
- Plain GPL has **no network-use clause**: running GPL software on our own server (a future API) does not by itself require releasing that server's source. AGPL would. A client SDK that bundles GPL code would be distribution again.

### 3.3 Model weights are separate from code licenses

- The engine's license does not change the weights' license. Each model and each **voice** has its own terms.
- Because we may run ads, **non-commercial** weights or voices must not be offered. Examples seen: XTTS-v2 (CPML, non-commercial), Fish Audio, VibeVoice, Higgs, Voxtral, F5-TTS, MMS-TTS. [Search / Unverified for MMS-TTS and F5]
- Some licenses need attribution (Pocket TTS weights are CC-BY-4.0 [Verified: model card]). Some have use restrictions (Supertonic weights are OpenRAIL-M [Verified: model card]).
- Every registry entry therefore carries: license id, license URL, attribution text, `commercialUse` flag, and a `restrictions` note. The UI shows these. A build step fails if a model has no license data.

### 3.4 Things to settle before writing code

1. **Does GPL-3.0 combine cleanly with every dependency we plan to ship?** Apache-2.0 and MIT are generally compatible with GPL-3.0. OpenRAIL-M applies to *weights* (data), not code, but its use restrictions should be reviewed by a lawyer.
2. **Separate-program question:** loading eSpeak as a separate WASM module that only exchanges messages may or may not count as a "combined work". This decides how isolated the rest of our code can be. Ask counsel; if we simply release everything under GPL-3.0 the question is moot.
3. **Contributor policy.** Accepting outside contributions under GPL-3.0 limits any later relicensing. Decide on a DCO/CLA stance before accepting PRs.
4. **Trademarks.** Check "OpenTTS" and "FreeTTS" before committing to a name (see section 12).

---

## 4. Model catalogue

Sources: web searches and model cards read in this session. Re-verify each row during its spike (section 10). Sizes are approximate.

### 4.1 Tier A: build first

| Model | Params / size | License | Browser path | Languages | Known conditions |
|---|---|---|---|---|---|
| **Kokoro-82M** | 82M; about 80 MB (q8) to 327 MB (fp32) [Verified: audiobook-tools comments] | Apache-2.0 [Search] | Transformers.js `StyleTextToSpeech2Model`, WebGPU/WASM [Verified] | v1.0: 8 languages, 54 voices [Search]; audiobook-tools uses 28 English voices | Other languages need a phonemizer per language (with GPL accepted, eSpeak can supply many [Unverified]); Japanese and Chinese need external adapters [Search] |
| **Supertonic** | 66M [Verified: model card] | Code MIT, weights OpenRAIL-M [Verified: model card] | `onnxruntime-web`, WebGPU/WASM, repo has a `web/` directory [Verified: model card] | Card tags English only. "Supertonic 3" mirrors exist; multilingual claims **not verified** | Read the LICENSE for OpenRAIL-M restrictions. Third-party mirrors say Supertone is winding down [Search, unconfirmed]: **pin and self-host the files** |
| **KittenTTS** (legacy v0.8 weights) | Nano 15M (25 MB int8 / 56 MB), Micro 40M (41 MB), Mini 80M (80 MB) [Search] | Apache-2.0 [Search] | `onnxruntime-web`; community WebGPU demo exists [Search]. Only nano fp32 confirmed on WebGPU; micro/mini are int8 and may fall back to WASM [Search] | English | The pip package phonemizes with eSpeak NG (GPL), now acceptable. **KittenTTS 2 is a different, non-permissive product: do not use** [Search] |
| **Pocket TTS** (Kyutai) | 100M; about 300 MB in the browser [Search] | Code MIT; weights CC-BY-4.0 [Verified: model card]; **voices have their own licenses, some reportedly non-commercial** [Search] | Community ports only (ONNX Runtime Web, Rust/WASM, Candle/WASM, jax-js). No official browser support [Verified: model card]. The jax-js demo requires WebGPU [Search] | English, French, German, Portuguese, Italian, Spanish (6; one source says 7) [Verified: model card says 6] | HF repo is **gated** (users must accept terms and a "Prohibited use" section applies [Verified]): check whether we may redistribute and self-host. Voice cloning raises misuse concerns (6.4) |

### 4.2 Tier B: the large voice catalogue

| Model | Notes |
|---|---|
| **Piper voices** (VITS ONNX) | Hundreds of voices, 30+ languages [Search]. Engine now GPL-3.0 (`piper1-gpl`); the original MIT repo was archived October 2025 [Search]. Phonemizes with eSpeak NG, which is acceptable under the GPL decision. **Voice licenses vary per voice** (CC-BY, CC0, some restricting commercial use) [Search]: store the license per voice and **hide non-commercial voices while ads are on**. Browser ports exist (`piper-tts-web`, `vits-web`, `webtts`) [Search]; **check each port's license** |
| **sherpa-onnx (WASM)** | Apache-2.0 [Unverified]. Its docs navigation lists Piper, MMS, KittenTTS, PocketTTS, SupertonicTTS and ZipVoice pages [Verified: nav of docs page], but I could **not** confirm which of them run in WebAssembly. Spike first: if it works, one runtime could cover several models and cut maintenance |

### 4.3 Tier C: optional or to test

| Model | Status |
|---|---|
| **Chatterbox Turbo** | MIT; browser build about 539 MB at q4f16, WebGPU only, English [Search]. Output carries a watermark and one source says Resemble retired the project in August 2026 [Search]. Heavy: gate behind a GPU capability check, opt-in |
| **Soprano-80M** | Apache-2.0; community ONNX web build mentioned, **no confirmed browser demo** [Search] |
| **Phonon 31M** | License differs by variant (one Apache variant; 40M models CC-BY-NC) [Search] |
| **Ming-3.0-tts-tiny (31M)** | MIT per one ranking, **no independent benchmarks** [Search] |
| **MeloTTS** | MIT, CPU real-time, few languages; browser feasibility unverified [Search] |
| **Web Speech API** | Not a model. The browser's own voices: zero download, any language the OS provides. Useful as a fallback and a language-coverage filler |

### 4.4 Excluded

| Model | Reason |
|---|---|
| XTTS-v2 | CPML, non-commercial [Search] |
| Fish Audio S2-Pro | Research or paid commercial license [Search] |
| VibeVoice | Research and development only per model cards [Search] |
| Higgs TTS 3, Voxtral TTS | Non-commercial [Search] |
| F5-TTS, MMS-TTS | Flagged non-commercial [Search / Unverified] |
| Qwen3-TTS, Orpheus (3B), CosyVoice 3, Dia2 | Permissive or unclear licenses but **too heavy for browsers** (revisit if WebGPU capacity grows) |

---

## 5. Architecture

### 5.1 Shape

- **Static site only, built with Astro** (decided by the owner; TypeScript throughout). No back end. Astro's static output gives us pre-rendered HTML for every model, voice and language page (the SEO plan in section 11 depends on this), while the interactive playground is a single client-side **island**.
  - **Island framework:** React, matching audiobook-tools (Astro + React islands, per its `CLAUDE.md` [Verified]). Preact via an alias is an option if the bundle budget demands it. Record the final choice in Phase 0.
  - **Pages generated from the registry:** `getStaticPaths()` reads `registry/models.json` at build time to emit `/models/<id>/`, `/languages/<code>/` and `/voices/<id>/` pages, so a new registry entry produces its own SEO page automatically.
  - **Workers:** each engine worker is created with `new Worker(new URL('./engine.worker.ts', import.meta.url), { type: 'module' })`, the same pattern audiobook-tools uses in `kokoro-client.ts` [Verified]. Check in the Phase 0 spike that Astro's Vite build bundles module workers and WASM assets correctly (including `onnxruntime-web` WASM files) before relying on it.
  - **Load only when needed:** the playground island uses `client:only="react"` (or `client:visible`) and imports engine code dynamically, so landing and content pages ship almost no JavaScript and the model code loads only after the visitor picks a model.
  - **Deploy:** Cloudflare Workers static assets serving `./dist`, configured the way audiobook-tools does it (`wrangler.jsonc` with `assets.directory: ./dist`, `html_handling: auto-trailing-slash`, `not_found_handling: 404-page`) [Verified]. This is a repository pattern to copy, not code to import.
- **One Web Worker per engine.** Workers are created on demand and terminated on model switch.
- **A model registry** (`models.json`, validated by a schema) drives the entire UI.
- **A thin adapter per engine** implements one TypeScript interface.
- **Weights hosted outside the site bundle** (section 8), because Cloudflare caps single static assets at 25 MiB [Search: Cloudflare docs].

### 5.2 Repository layout (proposed)

```
opentts/
  LICENSE                  GPL-3.0 text
  NOTICE.md                third-party licenses and attributions (generated)
  PLAN.md                  this file
  README.md
  package.json / pnpm-lock.yaml
  wrangler.jsonc           Cloudflare deploy config
  registry/
    models.json            the registry (source of truth)
    schema.json            JSON Schema for the registry
  astro.config.mjs
  src/
    pages/                 Astro pages: index, /models/[id], /languages/[code], /voices/[id],
                           /licenses, /about, /privacy (static, generated from the registry)
    layouts/ components/   static Astro components (cards, license badges, sample players)
    islands/
      Playground.tsx       the one interactive island (model picker, voice picker,
                           settings, text area, player); loaded client-side only
    core/
      adapter.ts           the Adapter interface and message types
      engine-client.ts     main-thread wrapper: worker lifecycle, promises, abort
      device.ts            WebGPU/WASM detection and the capability probe
      selfcheck.ts         generic audio sanity check (noise/silence/NaN/length)
      chunker.ts           sentence chunking
      audio/               playback queue, WAV and MP3 encoders
      storage.ts           Cache Storage / OPFS wrapper, quota handling
    engines/
      kokoro/              worker + adapter
      supertonic/
      kitten/
      pocket/
      piper/
      webspeech/
  scripts/
    check-registry.ts      fails the build on missing license data
    render-samples.ts      pre-render a sample per voice (CI artifact)
    fetch-models.ts        download, hash and upload weights to storage
  tests/
    unit/ e2e/ audio/
  docs/
    ADDING-A-MODEL.md
    LICENSES.md
    STATUS.md
```

### 5.3 The registry

One entry per **model**; voices nested. Illustrative shape (final schema is a Phase 0 deliverable):

```jsonc
{
  "id": "kokoro-82m",
  "name": "Kokoro",
  "engine": "kokoro",                    // which adapter handles it
  "version": "v1.0",
  "source": { "homepage": "...", "repo": "...", "revision": "<pinned commit>" },
  "weights": [
    { "file": "model_q8.onnx", "url": "<our storage URL>", "bytes": 0, "sha256": "...", "variant": "wasm-q8" },
    { "file": "model_fp32.onnx", "url": "<our storage URL>", "bytes": 0, "sha256": "...", "variant": "webgpu-fp32" }
  ],
  "sampleRate": 24000,
  "device": { "webgpu": "preferred", "wasm": "supported", "minMemoryMB": 1024 },
  "languages": ["en-US", "en-GB"],
  "license": {
    "id": "Apache-2.0", "url": "...", "commercialUse": true,
    "attribution": "...", "restrictions": null
  },
  "settings": [
    { "key": "speed", "label": "Speed", "type": "range", "min": 0.5, "max": 2, "step": 0.05, "default": 1 }
  ],
  "voices": [
    {
      "id": "af_heart", "name": "Heart", "language": "en-US", "gender": "female",
      "license": { "id": "...", "commercialUse": true, "attribution": null },
      "sample": "samples/kokoro/af_heart.mp3"
    }
  ],
  "status": "stable"                     // stable | experimental | hidden
}
```

Rules enforced by `check-registry.ts` in CI:

- Every model and every voice has license data; `commercialUse: false` entries are excluded from the production build while ads are enabled.
- Every weight file has a `sha256` and a byte size, and the file at the URL matches.
- Every voice has a sample file.
- `revision` is a full commit hash, never a branch name.

### 5.4 The adapter interface (contract)

The main thread never touches engine internals; it speaks only this protocol (compare section 2):

```ts
interface Adapter {
  // Probe: can this engine run here, and on which device?
  capabilities(): Promise<{ webgpu: boolean; wasm: boolean }>;

  // Download weights (with progress), build the session, run the self-check.
  load(opts: { device: 'webgpu' | 'wasm'; onProgress(loaded: number, total: number): void }): Promise<LoadResult>;

  // Stream audio. Each chunk carries its own sample rate.
  speak(req: { text: string; voiceId: string; settings: Record<string, unknown>; signal: AbortSignal },
        onChunk: (c: { index: number; total: number; text: string; audio: Float32Array; sampleRate: number }) => void): Promise<void>;

  // Optional: engine-specific extras (e.g. phonemize, voice blend)
  extras?: Record<string, (...args: unknown[]) => Promise<unknown>>;

  dispose(): void;
}

type LoadResult =
  | { ok: true; device: 'webgpu' | 'wasm' }
  | { ok: false; reason: 'gpu-selfcheck-failed' | 'download-failed' | 'out-of-memory' | 'unsupported'; detail?: string };
```

Message protocol between client and worker follows audiobook-tools (`id`-tagged request/reply, `progress`, `chunk`, `done`, `error`, `cancel`) but with `sampleRate` on every chunk.

### 5.5 Device and fallback logic

1. Detect WebGPU (`navigator.gpu.requestAdapter()`), memory hints, and mobile.
2. Pick the variant per the registry (`webgpu-fp32` vs `wasm-q8`).
3. After a WebGPU load, run the **self-check** on a fixed test sentence with a timeout (audiobook-tools used 45 s; calibrate our own). Score the audio generically: not silent, not NaN, not clipped, plausible length, not noise-like.
4. On failure: terminate the worker, remember `gpu-failed:<model>:<revision>` in `localStorage`, and relaunch on the CPU.
5. Let the visitor force "Use processor" and "Use graphics card again".
6. **No COOP/COEP headers.** audiobook-tools forbids them [Verified], and OpenTTS is also likely to embed third-party ad scripts, which cross-origin isolation breaks. So WASM runs **single-threaded**. Budget for that: measure real-time factor on a mid-range laptop and a mid-range phone and put an honest "may be slow on your device" warning in the UI when the predicted real-time factor is poor.

### 5.6 Text handling

- Sentence chunker shared by all engines, with per-engine max-token limits supplied by the adapter.
- Normalization (numbers, dates, abbreviations) is **per language**; start with English, document gaps for other languages.
- Streaming playback: queue chunks into an `AudioContext`, start playing at the first chunk.
- Long text: hard cap in v1 (for example 10,000 characters), lifted later with a progress UI and background-safe processing.
- Export: WAV (trivial) and MP3 (JS encoder, check its license before choosing), stitched with a short crossfade or silence at chunk joins.

---

## 6. UX plan

### 6.1 Core screen

1. **Model picker:** cards showing name, size to download, device needs, languages, license badge, and a quality/speed hint measured by us, not claimed by model authors.
2. **Voice picker:** filtered by language, with a play-sample button (pre-rendered files, so previewing costs no download).
3. **Settings panel:** generated from the registry's `settings` schema.
4. **Text area** with character counter and the cap.
5. **Play / stop / download.**
6. **Progress states:** "Downloading model (n of m MB)", "Preparing", "Generating", with cancel at every stage.

### 6.2 First-use cost, handled honestly

- Show the download size **before** the download starts and ask for an explicit click on large models (over about 100 MB). Warn on mobile data using `navigator.connection` where available.
- Cache downloads and show "Cached. Ready offline" afterwards. Offer a "Clear downloaded models" control with sizes.
- Handle storage quota errors with a clear message, not a silent failure.

### 6.3 Device honesty

- Never promise real-time. After the first synthesis show measured speed ("generated 12 s of audio in 4 s").
- On weak devices, steer to the smallest models.
- Accessibility: keyboard-complete, screen-reader labels, visible focus, respects reduced motion. Run axe in CI.

### 6.4 Responsible use

- Voice cloning (Pocket TTS and others) can impersonate people. Do not ship cloning in v1. If added later: require an explicit consent statement, add a visible notice, and follow each model's "Prohibited use" terms.
- OpenRAIL-M (Supertonic) bars impersonation and undisclosed synthetic content [Search]. The UI should say generated audio is synthetic where a license requires it.

---

## 7. Phases, with acceptance criteria

### Phase 0: Foundations (about 3–5 days)

Deliverables:
- Astro repo scaffold (TypeScript strict, React integration), GPL-3.0 `LICENSE`, `README`, CI (`astro check`, lint, unit tests, build).
- Spike inside the scaffold: a module worker plus an `onnxruntime-web` WASM file bundled by Astro's build and served from the deployed Worker, confirming single-threaded WASM runs with no COOP/COEP headers.
- Registry-driven static pages: `getStaticPaths()` emits a model page per registry entry (with the fake engine as the first entry).
- Registry schema and `check-registry.ts`.
- `Adapter` interface, `engine-client`, `device`, `selfcheck`, `chunker`, playback, WAV export.
- A fake "sine-wave" engine used for tests, so the app shell is testable without any model.

Accept when: the shell plays a test tone through the full path (picker → worker → chunk stream → audio → download) and CI is green.

### Phase 1: First real engine (about 1 week)

Supertonic is the proof, because it is small and ONNX with an official web path [Verified: model card].

- Spike (see 10): confirm the web build runs, real size, speed on CPU and GPU, audio quality, license text read in full.
- Implement the adapter with load progress, self-check, cancellation.
- Self-host and pin the weights (section 8).

Accept when: a visitor on desktop Chrome hears speech within one click after the download, and cancel works at every stage. A failure of the GPU self-check demonstrably falls back to CPU (test by forcing a bad result).

### Phase 2: Kokoro (about 1 week)

- Re-implement the Kokoro engine against the generic interface, **with our own code** (see 3.4 on reusing audiobook-tools code).
- With GPL accepted, evaluate using `kokoro-js` directly versus our own port of the audiobook-tools approach. Pick one and record why.
- Add all Kokoro v1.0 languages one at a time. For each: phonemizer, 5 test sentences, native-speaker or at least careful listen test.

Accept when: English voices match the quality of audiobook-tools' Kokoro and at least Spanish, French and Italian are listen-tested.

### Phase 3: KittenTTS and Pocket TTS (about 1–2 weeks)

- KittenTTS: Nano, Micro, Mini (legacy weights only). Confirm the phoneme set matches the model's expectation.
- Pocket TTS: resolve the redistribution question first (gated repo, voice licenses). If self-hosting is not permitted, either load from the HF origin with the user's own acceptance or drop it. Choose a browser port by measured speed and size, not by popularity.

Accept when: each model passes the self-check on at least three different machines and the license/attribution panel is correct.

### Phase 4: Piper voices and sherpa-onnx (about 2 weeks)

- Spike sherpa-onnx WASM first: which model types really run, what is the real bundle size, speed on CPU, does it need eSpeak data files (and is that acceptable under our license choice).
- Choose the Piper runtime (sherpa-onnx versus a dedicated port) after the spike.
- Ingest the voice list with **per-voice license data**; auto-hide non-commercial voices. This is the highest-risk data-entry step: automate it and review it by hand.

Accept when: at least 50 voices across at least 10 languages work, every one has license metadata, and none flagged non-commercial appears in the production build.

### Phase 5: Hardening and launch (about 1–2 weeks)

- Real-device testing matrix (section 9).
- Performance and memory budgets (9.3).
- SEO, content pages, `NOTICE`/licenses page, privacy page.
- Ads (only after the product is stable; see 13).
- Legal review of the license mix.

### Phase 6: Later

Web Speech fallback (can come earlier; it is trivial), Chatterbox Turbo as opt-in, tests of Soprano, Phonon, Ming tiny and MeloTTS, then an optional hosted API (section 14).

---

## 8. Hosting and delivery

### 8.1 The constraint

Cloudflare Pages and Workers static assets cap **one file at 25 MiB** [Search: Cloudflare Pages limits page]. Most model files exceed this. The site code, small JSON and samples are served from the Worker/Pages build; **weights live elsewhere**.

### 8.2 Plan

- **Primary:** Cloudflare R2 behind a custom subdomain, public bucket, CORS set for our origin. As I recall, R2 has no egress fees and a free storage tier of about 10 GB; **[Unverified] confirm current pricing and free-tier limits before relying on this**, including operation counts.
- **Fallback origin:** Hugging Face at a pinned commit (what audiobook-tools does today [Verified]). Free, but with no uptime guarantee, and gated repos cannot be hot-linked.
- **Files over any limit:** split into chunks and reassemble in the worker, or use range requests.
- **Integrity:** the registry stores `sha256` per file. The worker verifies after download and refuses to load on mismatch.
- **Immutability:** weights are published to content-addressed or versioned paths and never overwritten.
- **Caching headers:** long-lived `immutable` for weights; short for the registry.
- **Dependencies:** pin ONNX Runtime and any WASM at exact versions and host them ourselves rather than relying on a public CDN, so nothing can change under the live site. (audiobook-tools loads ORT from jsDelivr at an exact version [Verified]; self-hosting is stricter.)

### 8.3 Budget to calculate before launch

Total weight storage ≈ sum of all variants offered. Rough first estimate, **to be replaced with measured values**: Kokoro (q8 + fp32) about 400 MB, Kitten about 200 MB, Supertonic and Pocket TTS a few hundred MB, Piper voices tens of MB each times the number offered. If Piper is offered broadly, storage could pass the free tier: decide a curated subset (for example 5–10 best voices per major language) and lazy-load the rest from a secondary origin.

---

## 9. Testing and verification

### 9.1 Per-model "spike checklist" (do this before building any adapter)

For each candidate, record the answers in `docs/spikes/<model>.md`:

**Licensing**
- [ ] Code license read from the repository's own LICENSE file.
- [ ] Weights license read from the model card **and** the LICENSE file.
- [ ] Every voice's license (if separate).
- [ ] Commercial use allowed? Ads allowed? Attribution text required?
- [ ] Use restrictions (OpenRAIL-M style)? List them.
- [ ] May we redistribute the weights from our own storage? (Gated repos: read the terms.)
- [ ] Compatible with GPL-3.0 for the code we ship? (Ask counsel if unsure.)

**Technical**
- [ ] Runs in a browser at all: runtime (ORT Web, Transformers.js, WASM build, other).
- [ ] WebGPU works; WASM works; which precision per device.
- [ ] Real download size of each variant; peak memory during load and during synthesis.
- [ ] Time to first audio and real-time factor on: low-end laptop CPU, mid laptop with integrated GPU, a mid-range Android phone, an iPhone.
- [ ] Single-threaded WASM only (no COOP/COEP): is it still usable?
- [ ] Phonemizer needed? Which one? License of that phonemizer?
- [ ] Max input length per call; behavior past it.
- [ ] Sample rate, channels, output range (clipping?).
- [ ] Deterministic or sampled output? (Affects tests.)

**Quality**
- [ ] 20-sentence listen test: names, numbers, dates, abbreviations, questions, long sentences.
- [ ] Stability: any hallucination, repeats, skipped words, noise?
- [ ] Languages tested and by whom.

**Operational**
- [ ] Is the project maintained? Last release; announced discontinuation? (Supertonic: mirrors claim wind-down, unconfirmed [Search].)
- [ ] Any telemetry or network calls the runtime makes on its own? (Privacy promise.)
- [ ] Any watermarking in the output? (Chatterbox [Search].)

**Decision:** ship / ship experimental / hold / reject, with the date and the evidence.

### 9.2 Automated tests

- **Unit:** registry schema, license rules, chunker, WAV/MP3 writers, self-check scoring (feed it noise, silence, NaN, clipped, truncated, and real speech).
- **Adapter contract tests:** one shared suite every adapter must pass (load, progress monotonic, speak streams ordered chunks, cancel stops within one chunk, dispose frees memory).
- **E2E (Playwright):** the pre-installed Chromium is available in cloud containers. Cover the main flow with the fake engine for speed, plus a small nightly job that downloads and runs real models.
- **Audio round-trip check:** transcribe generated audio with an open speech-to-text model and compare to the input text (audiobook-tools used a Whisper round-trip for its samples [Verified: STATUS notes]). Use it as a regression signal, not as proof of quality.
- **Accessibility:** axe on every page and state.

### 9.3 Real-device matrix and budgets

Matrix (minimum): Chrome and Edge (Windows, with and without discrete GPU), Chrome on macOS, Safari on macOS and iOS, Firefox desktop, Chrome on a mid-range Android.

Budgets to set after the first spike, then enforce in CI where possible:
- JavaScript shipped before any model loads: small and fixed (decide a number, e.g. under 300 KB gzipped).
- Peak memory per model and a refusal threshold below which we do not offer the model.
- Real-time-factor threshold below which the UI shows a slow-device warning.

### 9.4 Privacy verification

- Network audit: after the model is cached, synthesizing text must produce **zero** network requests carrying user text. Add a Playwright assertion for this on every engine.
- No analytics that capture input text. If analytics are added, review them against this rule.

---

## 10. Security and robustness

- **Supply chain:** pin every dependency and model file by hash; review model repos for unexpected code (some ship custom loaders).
- **CSP:** strict content-security-policy; allow only our own origins and the ad provider once ads exist.
- **Worker isolation:** each engine in its own worker so a crash does not take down the page.
- **Memory and failure handling:** out-of-memory and quota errors must surface as readable messages with a "try a smaller model" action, not a blank page.
- **Abuse:** there is no server to abuse, which is the point. A future API would need rate limiting and abuse controls (section 14).
- **Third-party scripts (ads):** they run in the same origin context unless isolated. Keep them away from any page that handles text input, or isolate them in a sandboxed iframe, once ads exist.

---

## 11. SEO and content plan

Data from DataForSEO (Google Ads estimates, US, last 12 months), plus web searches. **I could not get live SERP positions (the SERP API calls timed out)**, so competitor findings are from web searches, not rank tracking. [Search]

| Keyword | Monthly searches (US) | Note |
|---|---|---|
| free tts | 40,500 | "freetts" shows the same figure (grouped); much of this is people looking for the existing FreeTTS product |
| free text to speech | 18,100 | generic |
| free ai voice generator | 8,100 | |
| text to speech online | 5,400 | |
| open tts | about 9,900 average (6,600 in Nov 2026) | mixed intent, includes people typing it for OpenAI TTS |
| open source tts / open source text to speech | about 320 each | small, exactly our audience |
| free tts online | 1,000 | |
| opentts | 70 | brand does not exist yet |

Competition observations [Search]: results for "free tts" are dominated by established players and listicles (FreeTTS, Narakeet, Murf, TechRadar, ttsfree.com, tts.ai, free.ai, AlternativeTo). Results for "open tts" are weaker and more technical (PyPI package, Open TTS Tracker on Hugging Face, Open WebUI docs, a Firefox add-on).

Recommendations:

1. **Domain:** `opentts.app` as the primary (reasoning in section 12).
2. **Targets:** lead with "open source / open TTS" intent, and write the home page and titles so they also serve "free text to speech" honestly, for example "Free, open-source text to speech in your browser. No signup."
3. **Content that can rank for the long tail:** one page per model (what it is, license, voices, sample audio, size, how fast), a "compare open-source TTS models" page, a language hub page per language, and "how it works: runs on your device".
4. **Technical SEO:** static HTML for every model/voice page (not client-rendered only), sitemap, structured data where accurate, fast LCP (do not load model code on the landing view).
5. **Do not expect the domain to do the ranking work.** Exact-match domains probably help a little via click-through and brand searches, but not against entrenched brands. The "free tts" head term is a long-term target at best.
6. Track with Search Console from day one; use the existing Search_Data tooling for indexing checks.

---

## 12. Naming and domain

Decision recommended: **opentts.app**.

Reasons: it matches the product ("open" is the differentiator), it avoids sitting next to the existing **FreeTTS** brand (confusion and possible trademark trouble), it does not put "free" in the name when a paid API is a stated possibility, and `.app` suits a consumer web app better than `.dev`.

To check before buying or launching:

- [ ] Domain availability, history, and any blacklisting.
- [ ] Trademark search for "OpenTTS" and "FreeTTS" in the relevant jurisdictions.
- [ ] The existing **OpenTTS** software project (an MIT-licensed Docker server by synesthesiam, with at least one archived mirror [Search]) and the **Open TTS Tracker**: confirm no confusion or conflict, and consider mentioning them respectfully in the About page.
- [ ] Whether `freetts.dev` is related to the FreeTTS product. I could not confirm either way [Search]. Do not use it as a primary domain.
- [ ] Social handles and the package/repo names.

---

## 13. Monetization

The user-stated plan: display ads first; a free-or-paid API later.

- **Ads:** allowed under GPL. Keep ad scripts away from the text-input surface, keep page speed and accessibility intact, and do not let ad revenue drive adding models with unclear licenses. Respect each model's terms: **none of the offered weights or voices may be non-commercial.**
- **Sponsorship and donations** are an alternative with no ad-script risk.
- **Affiliate links** only where clearly labelled and relevant.

---

## 14. Possible later: a hosted API (out of scope now)

Because the product's promise is "free for me and for users", an API is where real costs return (GPU/CPU time, bandwidth, abuse). If pursued:

- Plain GPL does not require releasing server code, but check each dependency for AGPL.
- A client SDK that bundles GPL code would need its source released.
- Rate limits, authentication, abuse monitoring, and a clear cost model are required before launch.
- Keep it a separate service so the free browser product stays unaffected.
- Decide pricing only after measuring real compute cost per character.

---

## 15. Risks and mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| A model's license turns out to forbid ads or redistribution | Legal exposure, forced takedown | Spike checklist (9.1) before any adapter; per-voice license data enforced by CI; legal review before launch |
| Upstream project disappears (e.g. Supertonic wind-down claim [Search]) | Weights vanish | Self-host pinned copies where license allows; keep the hash |
| Single-threaded WASM too slow on many devices | Poor experience, high bounce | Prefer small models; show measured speed; WebGPU path; honest warnings |
| WebGPU produces garbage on some drivers | Users hear noise | Self-check on every WebGPU load; remembered fallback |
| Large downloads on mobile data | Anger, quota failures | Show size first, require click, detect cellular, handle quota errors |
| Storage costs exceed free tier | Surprise bills | Compute budget (8.3); curate Piper voices; set R2 alerts; verify free-tier numbers first |
| GPL/OpenRAIL-M interplay misjudged | Compliance problem | Counsel review; keep a LICENSES doc generated from the registry |
| Name conflicts (FreeTTS, existing OpenTTS) | Confusion, trademark claim | Trademark search before launch (12) |
| Voice-cloning misuse | Reputational and legal | No cloning in v1; consent flow and terms if added later |
| Maintenance load grows with every engine | Project stalls | Hard cap on engines per phase; shared adapter contract tests; mark engines `experimental` until stable |
| Quality varies and brand suffers | Weak first impression | Curate: label each model's strengths honestly; do not list weak models just to inflate counts |

---

## 16. Open questions (need an owner's decision)

1. Final license: GPL-3.0 as planned? Any contributor agreement?
2. Final name and domain, after the trademark checks in section 12.
3. ~~Vite or Astro for the app shell?~~ **Decided: Astro** (React island for the playground; see 5.1). Still open: React versus Preact for the island.
4. Hosting split: R2 primary and HF fallback, or R2 only?
5. Piper scope: full catalogue or curated subset? Where to draw the line given storage?
6. Languages at launch beyond English: which ones, and who can listen-test them?
7. Text length cap for v1.
8. Is voice cloning explicitly out for v1?
9. Analytics: none, or privacy-respecting and text-free?
10. When to enable ads relative to launch?

---

## 17. First five concrete tasks

1. Create the Astro scaffold (TypeScript strict, React island, GPL-3.0 `LICENSE`, README with the privacy promise, CI), and prove that a module worker with a WASM asset builds and runs.
2. Write `registry/schema.json` and `scripts/check-registry.ts`, with failing tests for missing license data.
3. Implement `Adapter`, `engine-client`, `device`, `selfcheck`, `chunker`, playback and WAV export, with the fake engine.
4. Run the Supertonic spike (9.1) and write `docs/spikes/supertonic.md`.
5. Implement the Supertonic adapter end to end, behind the registry.

After these five, the architecture is proven and every later model is an incremental addition.

---

## Appendix A: Source notes

- audiobook-tools files read: `CLAUDE.md`, `src/workers/kokoro.worker.ts`, `src/engine/kokoro-client.ts`, `src/engine/voices.ts` (first 60 lines), `wrangler.jsonc`, and parts of `docs/STATUS.md`.
- Model facts come from: the Supertonic and Pocket TTS Hugging Face model cards (read directly), search results for KittenTTS, Soprano, Chatterbox, Piper, Kokoro languages, and a third-party license roundup (cekura.ai, which is an aggregator: treat its license statements as pointers, not authority).
- Cloudflare limits from Cloudflare's Pages documentation (via search result).
- Search volumes from DataForSEO's Google Ads search-volume endpoint (US, English); they are estimates, and DataForSEO SERP endpoints timed out so no live ranking data was obtained.

## Appendix B: What I did not verify

- The contents of `g2p.ts`, `voice-check.ts`, the narrator code, and how `kokoro-js` compares to the custom Kokoro code.
- Which sherpa-onnx models actually run in WASM.
- Whether any Piper browser port's license is compatible with GPL-3.0.
- Exact R2 free-tier limits and current pricing.
- Pocket TTS's full voice license list and whether redistribution is permitted.
- Soprano, Phonon, Ming and MeloTTS in a browser.
- Trademark status of "OpenTTS" and "FreeTTS", and domain availability.
- Live Google rankings for any keyword.
