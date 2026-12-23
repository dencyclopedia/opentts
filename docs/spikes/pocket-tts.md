# Spike: Pocket TTS (BUILD.md step 10g)

Status 2026-12-12: **licence and gate read; weights not downloaded** (the weight file needs a Hugging Face token: HTTP 401 without one).

## Gate text (read from the public README front matter of `kyutai/pocket-tts`, revision `64d365c78d353ddeadadf12dd2a2baaeeb7ae602`)

> Prohibited use: Use of our model must comply with all applicable laws and regulations and must not result in, involve, or facilitate any illegal, harmful, deceptive, fraudulent, or unauthorized activity. Prohibited uses include, without limitation, voice impersonation or cloning without explicit and lawful consent; misinformation, disinformation, or deception (including fake news, fraudulent calls, or presenting generated content as genuine recordings of real people or events); and the generation of unlawful, harmful, libelous, abusive, harassing, discriminatory, hateful, or privacy-invasive content. We disclaim all liability for any non-compliant use.

The gate also asks for company or university and "Work / Studies / Fun". Weights licence: CC-BY-4.0. Repo gate: `auto` (approved automatically after the form).

**Reading:** no ban on re-hosting and none on commercial use. It forbids cloning and deceptive use. Safeguards (PLAN §16.12): no voice cloning in the tool; the terms page and the model page pass the prohibited-use list on to visitors; attribution to Kyutai (CC-BY-4.0) on the model page and in `/licenses/`. [Unverified] by a lawyer: whether a mirror honours a click-through gate; the form is a Hugging Face login step we cannot show to visitors. Owner decision needed before shipping the mirror.

## Voices (`kyutai/tts-voices`, public, read 2026-12-12)

| Folder | Licence | Ship? |
|---|---|---|
| `voice-donations/` | CC0 | yes |
| `voice-zero/` | CC0 | yes |
| `vctk/` | CC BY 4.0 | yes, with attribution |
| `alba-mackenna/` | CC BY 4.0 | yes, with attribution |
| `cml-tts/fr/` | CC BY 4.0 | yes, with attribution |
| `expresso/` | CC BY-NC 4.0 | **never** |
| `ears/` | CC BY-NC 4.0 | **never** |
| `unmute-prod-website/` | mixed: `degaulle-2.wav` licence uncertain (author's guess "public domain"), `ex04_narration_longform_00001.wav` is Expresso (NC), `p329_022.wav` is VCTK | **no**: a real person's historic speech and an NC file; use only the voices that appear in the other folders |

Languages: English, French, German, Portuguese, Italian, Spanish (24-layer variants such as `italian_24l` are higher quality and slower; the repo also holds Dutch embeddings that the README does not list).

## Result (2026-12-12): it runs, and a browser port is feasible

Files used (all downloaded with the owner's Hugging Face token; none is committed):
- Weights: `kyutai/pocket-tts`, English bundle `english_2026-04` (6 layers). The ONNX export is third party: `KevinAHM/pocket-tts-onnx` rev `58a6d00cf13d239b6748cb0769f35c580a8f606c`, CC-BY-4.0, ungated. Int8 sizes: `flow_lm_main` 76.3 MB, `flow_lm_flow` 10.0 MB, `mimi_decoder` 22.7 MB, `text_conditioner` 16.4 MB: **about 125 MB** for a first run upstream. We store the last two with 8-bit weights (10.7 and 4.1 MB, `docs/spikes/8-bit-weights.md`): **about 101 MB**. `mimi_encoder` (voice cloning) is not needed and not shipped.
- Voices: `kyutai/pocket-tts-without-voice-cloning`, which is **not gated** and is Kyutai's own build without cloning (our policy). `embeddings/<name>.safetensors` hold a 125 x 1024 float32 audio prompt per voice (512 KB).
- Tokenizer: SentencePiece `tokenizer.model` (59 KB). A TypeScript unigram tokenizer must be written.

Pipeline (checked against the official `pocket-tts` 4.0.1 source and by listening-by-machine): `scripts/spikes/pocket-tts-onnx.py`
1. Text: capitalise the first letter, add a final full stop if missing, tokenise, run `text_conditioner`.
2. Zero the 18 `flow_lm_main` states from `bundle.json`; feed `[bos_before_voice, voice prompt]` as `text_embeddings` with an empty `sequence` (fills the KV cache), then the text embeddings the same way.
3. Loop: `sequence` = previous latent (NaN row for the first = BOS); `flow_lm_main` returns `conditioning` and `eos_logit`; draw noise with std sqrt(0.7) clamped to +-3; one Euler step with `flow_lm_flow(c, s=0, t=1, x)`; stop 3 frames after the first `eos_logit` above -4 (not before frame 3).
4. Decode each latent (times `emb_std` plus `emb_mean`, both 32 values from the original weights) with `mimi_decoder`, carrying its 56 states; 12.5 latents per second, 24 kHz, 1920 samples per frame.

Measured on this machine, one CPU thread, int8, English: 3.12 s of audio in 1.47 s (**real-time factor about 0.47**, so faster than real time here). Whisper small.en transcribed "Hello, this is a short test of the browser speech model" word for word. Not yet measured: browser WASM (ORT Web), phones, the 24-layer bundles (1.2 GB fp32, 305 MB int8) and the other languages.

## Browser engine (2026-12-12)
- `src/engines/pocket/`: ORT Web WASM (single thread), TypeScript SentencePiece tokenizer (ids match Python sentencepiece on 10 test strings), safetensors voice states, sampling loop, 160-character limit per request. Registered as `experimental` with 19 English voices (per-voice licences in the registry). Cloning is not offered; the Kyutai no-cloning voice repo is used.
- Headless Chromium on this sandbox (slow shared CPU): 4.2 s of audio in 7.3 s on the live preview, about 1.7 times real time; first use including the download took 17 s. Phones not measured.
- Files are on the preview bucket (sha256 checked against the local copies); 57 sample clips uploaded; Whisper WER mean 0.026 over the clips.
- Genders are not published by Kyutai: assigned from the VCTK list or measured pitch [Unverified].

## Other languages (2026-12-12)
- Shipped: German, Italian and Portuguese, each as its own 6-layer int8 export (about 101 MB, downloaded on first use of that language; only one language is held in memory). One voice per language: the model's own default voice, built at run time from the language's `bos_before_voice.npy` with no audio prompt.
- Latent statistics (`emb_mean`/`emb_std`) differ per language and are read from each language's `model.safetensors` (bf16); with the English ones the output is noise.
- Kyutai's per-language voice states (`languages/<lang>/embeddings/*.safetensors`) do not match these ONNX exports: with them the model babbles (reproduced with the official loop in Python for German, Italian and Spanish).
- Prompted voices (the six flat audio embeddings) were tried: German and Portuguese mostly unintelligible (word error 0.4 to 1.0); Italian and Spanish never emit end of speech. Default voice only.
- Word error (small multilingual speech recogniser, three test sentences, temperature 0.3): German 0.04 to 0.18, Italian 0.25, Portuguese 0.16; for comparison Piper 0.13 (German), 0.25 (Italian), 0.25 (Portuguese). Spanish was 0.5 to 0.8 against 0.05 to 0.12 for every other Spanish model here: not offered.
- French only has a 24-layer export (305 MB main model): not shipped.
- Third-party download scripts were read, not run.

## Labs (2026-12-12)
- Speed lab (headless Chromium, one thread, shared cloud CPU, 3 runs): real-time factor 1.44, load 1.8 s, first audio 7.1 s for two sentences. Slowest of the seven engines here (Kokoro 1.20, Supertonic 1.13, Phonon 0.46, Piper 0.41, KittenTTS 0.30); it is not faster than speaking on this CPU, so on a slow phone expect a wait before and between sentences. Phones and WebGPU not measured.
- Accuracy lab (20 English lines, small.en): numbers 0.05, names 0.14, dates 0.32, long sentences 0.00; similar to Piper and Kokoro. Four lines per cell, so small differences are noise.

## Still to do
1. Owner decision: mirror the weights on our bucket under the gate's prohibited-use terms (a short notice is on the model page), and add the same wording to the terms page.
2. Speed, accuracy, tricky-text and device labs for Pocket; a listening check before moving it from `experimental` (no person has listened to any Pocket voice).
3. Decision (2026-12-12): Spanish and French stay with the other models (Kokoro, Piper, KittenTTS, Supertonic all speak both and measured better). Revisit only if Kyutai or a third party publishes a better 6-layer export.
