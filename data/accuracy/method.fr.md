# Accuracy lab, French

Same round trip as the English lab (see `method.md`): the model reads a fixed French line, an open speech recogniser transcribes it, and we score the word error rate (WER) against the spoken form we expect.

- **ASR:** `small` (multilingual) through faster-whisper (CTranslate2, int8, CPU), beam 5, temperature 0, language `fr`. Whisper models are MIT-licensed. The recogniser makes errors of its own, so WER is a relative signal between models, not an absolute score.
- **Lines:** 20 French lines in 5 categories (numbers, dates, names, abbreviations, long sentences) in `data/tricky/lines.fr.json`, written for this site (CC0). Four lines per category: **cell means rest on 4 lines each, so differences of a few points are noise.**
- **Reference:** one accepted spoken form per line, chosen by us. A correct but different reading counts as errors. Both sides are lower-cased and punctuation is removed; digits in the transcript are first spelled out in French (numbers, euros and centimes, decimals). Lines avoid clock times and ordinals, whose readings vary too much to score.
- **Voices:** one French voice per model that speaks it: KittenTTS 2 Nano `fr-juliette`, KittenTTS 2 Mini `fr-camille`, Piper `fr_FR-siwis-medium`, Kokoro `ff_siwis`, eSpeak NG `fr`. WASM, rendered by `node scripts/tricky-lab.ts --lang=fr` (clips in `data/tricky/clips.fr.json`), scored by `python3 scripts/asr-wer.py --lang=fr` (results in `data/accuracy/results.fr.json`).
- **Abbreviations are not a reliable score** (the recogniser may write the short form where a voice says the long one); judge that category by listening.
- No native French speaker has listened to the clips or checked the references.
- **Rendered and scored again on 2026-12-23**, because the site now writes French numbers, dates, prices and common short forms out in words before any voice reads them. The lines and references are unchanged.
