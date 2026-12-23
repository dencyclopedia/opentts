# Accuracy lab, Portuguese (Brazil)

Same round trip as the English lab (see `method.md`): the model reads a fixed Portuguese line, an open speech recogniser transcribes it, and we score the word error rate (WER) against the spoken form we expect.

- **ASR:** `small` (multilingual) through faster-whisper (CTranslate2, int8, CPU), beam 5, temperature 0, language `pt`. Whisper models are MIT-licensed. The recogniser makes errors of its own, so WER is a relative signal between models, not an absolute score.
- **Lines:** 20 Portuguese lines in 5 categories (numbers, dates, names, abbreviations, long sentences) in `data/tricky/lines.pt.json`, written for this site (CC0). Four lines per category: **cell means rest on 4 lines each, so differences of a few points are noise.**
- **Reference:** one accepted spoken form per line, chosen by us. A correct but different reading counts as errors. Both sides are lower-cased and punctuation is removed; digits in the transcript are first spelled out in Portuguese (numbers, reais and centavos, decimals). Lines avoid clock times and ordinals, whose readings vary too much to score.
- **Voices:** one Portuguese voice per model that speaks it: KittenTTS 2 Nano `pt-juliana`, KittenTTS 2 Mini `pt-beatriz`, Piper `pt_BR-faber-medium`, Kokoro `pf_dora`, Pocket TTS `default-pt`, eSpeak NG `pt-br`. WASM, rendered by `node scripts/tricky-lab.ts --lang=pt` (clips in `data/tricky/clips.pt.json`), scored by `python3 scripts/asr-wer.py --lang=pt` (results in `data/accuracy/results.pt.json`).
- **Abbreviations are not a reliable score** (the recogniser may write the short form where a voice says the long one); judge that category by listening.
- No native Portuguese speaker has listened to the clips or checked the references.
- **Rendered and scored again on 2026-12-23**, because the site now writes Portuguese numbers, dates, prices and common short forms out in words before any voice reads them. The lines and references are unchanged.
