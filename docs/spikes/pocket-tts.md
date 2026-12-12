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

## Still to do

1. Hugging Face read token (owner, via the credential form), then download `tts_b6369a24.safetensors`, tokenizer files and the chosen voice embeddings, pin hashes in the registry.
2. Find or build a browser runtime: `pocket-tts-fast` (ORT Web, CPU only) or sherpa-onnx `modelType` 5. Measure real-time factor single-threaded (no cross-origin isolation).
3. Adapter, tests, samples, then the model page and registry entry; keep `hidden` until a listening check.
