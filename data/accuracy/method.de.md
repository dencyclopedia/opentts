# Accuracy lab, German

Same round trip as the English lab (see `method.md`): the model reads a fixed German line, an open speech recogniser transcribes it, and we score the word error rate (WER) against the spoken form we expect.

- **ASR:** `small` (multilingual) through faster-whisper (CTranslate2, int8, CPU), beam 5, temperature 0, language `de`. Whisper models are MIT-licensed. The recogniser makes errors of its own, so WER is a relative signal between models, not an absolute score.
- **Lines:** 20 German lines in 5 categories (numbers, dates, names, abbreviations, long sentences) in `data/tricky/lines.de.json`, written for this site (CC0). Four lines per category: **cell means rest on 4 lines each, so differences of a few points are noise.**
- **Reference:** one accepted spoken form per line, chosen by us. A correct but different reading counts as errors. Both sides are lower-cased and punctuation is removed; digits in the transcript are first spelled out in German (numbers, currency, times, years, decimals, ordinals before a month name).
- **Voices:** one German voice per model that speaks German: KittenTTS 2 Nano `de-anna`, KittenTTS 2 Mini `de-lena`, Piper `de_DE-thorsten-medium`, eSpeak NG `de`, Pocket TTS `default-de`. WASM, rendered by `node scripts/tricky-lab.ts --lang=de` (clips in `data/tricky/clips.de.json`), scored by `python3 scripts/asr-wer.py --lang=de` (results in `data/accuracy/results.de.json`).
- **Abbreviations are not a reliable score** (the recogniser may write "ca." where a voice says "circa"); judge that category by listening.
- No native German speaker has listened to the clips or checked the references.
- **Rendered and scored again on 2026-12-23**, because the site now writes German numbers, dates, prices and common short forms out in words before any voice reads them. The lines and references are unchanged.
