# Spike: Piper voices (curated)

Voices: `rhasspy/piper-voices` at `b955d4c0b44d917ff51af8cd5710545f874ccc54` (2026-12-11). The repository is tagged MIT; **each voice carries its training dataset's licence in its MODEL_CARD**, which is what decides here.

## Decision

- **Own adapter, no sherpa-onnx.** Piper's VITS ONNX files run on ONNX Runtime Web (WASM), the same runtime as Kokoro and Kitten, with phonemes from our own eSpeak NG build (`docs/spikes/espeak-ng.md`, function `ph_text_p`: phonemes with the clause punctuation put back, one sentence per line, as Piper's phonemizer does). This avoids the second WebAssembly runtime the sherpa-onnx spike (`docs/spikes/sherpa-onnx.md`) would have needed (its 2.x line has no eSpeak, its browser build had to be patched and rebuilt).
- **Nine voices, one at least per language we can phonemize.** Registry status stays `hidden` until the browser matrix is run and a person has listened.

| Voice | Language | Dataset licence (MODEL_CARD) | Shipped |
| --- | --- | --- | --- |
| en_US-ljspeech-medium | en-US | public domain | yes |
| en_GB-alba-medium | en-GB | CC BY 4.0 (and fine-tuned from the Hi-Fi TTS voice, CC BY 4.0) | yes, attribution |
| en_GB-cori-medium | en-GB | CC BY 4.0 (Hi-Fi TTS, NVIDIA) | yes, attribution |
| de_DE-thorsten-medium | de | CC0 | yes |
| es_ES-davefx-medium | es | CC0 | yes |
| fr_FR-siwis-medium | fr-FR | CC BY 4.0 (fine-tuned from Hi-Fi TTS, CC BY 4.0) | yes, attribution |
| it_IT-paola-medium | it | CC0 (fine-tuned from Hi-Fi TTS, CC BY 4.0) | yes, attribution |
| pt_BR-faber-medium | pt-BR | CC0 (fine-tuned from Hi-Fi TTS, CC BY 4.0) | yes, attribution |
| ru_RU-denis-medium | ru | CC0 | yes |

## Left out, and why

- **Non-commercial:** en_US-ryan (CC BY-NC-SA 4.0), en_US-hfc_female and hfc_male (CC BY-NC-SA 4.0), hi_IN-pratham and priyamvada (CC BY-NC-SA 4.0), ru_RU-ruslan (CC BY-NC-SA 4.0), tr_TR-dfki (CC BY-NC-SA 4.0).
- **Licence unclear ("See URL", "Unknown") or a custom licence:** en_US-lessac (Blizzard 2013 licence page), en_US-amy and kusal (Mycroft/mimic repositories, "See URL"), en_GB-jenny_dioco, de_DE-eva_k and it_IT-riccardo (M-AILABS "See URL"), ru_RU-irina (Unknown), zh_CN-huayan (Unknown).
- **Share-alike or AGPL data:** en_GB-northern_english_male (CC BY-SA), fr_FR-upmc (CC BY-SA), fr_FR-tom (AGPLv3). Whether a model trained on share-alike data must itself be share-alike is not settled [Verify with counsel]; left out until then.
- **Many speakers:** en_US-libritts_r (CC BY 4.0, 904 speakers) and arctic (mixed licences per speaker): could be added with a chosen handful of speakers.
- No commercially usable Hindi Piper voice exists; Hindi is covered by Kokoro and Kitten.
- **[Verify]:** a model trained on a CC BY / CC0 dataset is treated as carrying that licence's attribution duty only; confirm with counsel before launch. Attribution strings are in the registry (`voices[].license.attribution`) and must be printed on `/licenses/` and next to the voice.

## Technical

- Inputs: `input` (int64 ids), `input_lengths`, `scales` = [noise_scale, length_scale, noise_w] (from the voice's `.onnx.json`, length_scale divided by our speed), `sid` only when the model declares it. Ids: `^`, then each phoneme (NFD-normalised, symbols missing from `phoneme_id_map` dropped) followed by `_`, then `$`. Output audio is scaled to peak 0.95 (Piper scales to full scale). A 0.15 s gap is put between sentences in one chunk.
- Medium voices are 63 MB each upstream (low 63 MB, high 114 MB) and 16.6 to 16.9 MB as we ship them (weights stored as 8-bit integers, `docs/spikes/8-bit-weights.md`); one voice is loaded at a time, downloaded on first use (the engine load itself is only the eSpeak data and the runtime). The tool shows no progress during that first voice download yet [Open].
- WASM only, single thread. WebGPU for VITS was not tried.

## Measured (headless Chromium, WASM, 4 shared vCPUs, three workers at once)

`tests/e2e/piper.spec.ts`: all nine voices speak and pass the audio self-check; real-time factor 0.86 to 1.56 including the model download from local files (a single run alone is faster); every request is a same-origin GET without the text.

## Open

- Listening checks for every voice; punctuation handling ("," followed by a space) copies Piper's phonemizer from memory of its source [Unverified]: compare against `piper` output for a few sentences.
- Safari, Firefox, phones; WebGPU.
- Model files are fetched with a progress callback only through `ModelStore`; add voice-download progress to the load/speak contract.
