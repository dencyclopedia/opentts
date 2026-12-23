# Accuracy lab

Round trip: the model reads a fixed English line, an open speech recogniser transcribes it, and we score the word error rate (WER) against the spoken form we expect.

- **ASR:** `small.en` through faster-whisper (CTranslate2, int8, CPU), greedy-ish (beam 5, temperature 0), English. Whisper models are MIT-licensed. A small model was chosen so the lab runs in a CI-sized machine; it makes recognition errors of its own, so **WER here is a relative signal between models, not an absolute quality score**. The recogniser can also "fix" a mispronunciation from context.
- **Lines:** 20 lines in 5 categories (numbers, dates, names, abbreviations, long sentences) in `data/tricky/lines.json`. Four lines per category: **cell means rest on 4 lines each, so differences of a few points are noise.**
- **Reference:** one accepted spoken form per line, chosen by us. A correct but different reading (for example "twenty twenty seven" vs "two thousand twenty seven") counts as errors. Both sides are lower-cased, punctuation removed; digits in the transcript are first spelled out (numbers, ordinals, years, decimals, percentages, dollar amounts, clock times) with num2words, because the recogniser writes numbers as digits. Forms the conversion does not cover (for example 17:30 read as "five thirty") still count as errors.
- **Voices:** one English voice per model (see `data/tricky/clips.json`), WASM, rendered by `scripts/tricky-lab.ts`.
- **Abbreviations are not a reliable score here** (`reliable: false` in the results): the recogniser writes "FDA" or "a.m." as one token while a model that reads letter by letter produces separate letters, so WER mostly measures the transcript format. Judge that category by listening to the flagged clips.
- **Flag:** a line with WER above 0.3 is flagged for a human to listen to.
- **Dates:** the file's date is that of its oldest rows. All models were rendered and scored again on 2026-12-23 after two corrections: English numbers, dates, times and ranges are now written out before any model reads them, and KittenTTS 2 Nano gets the phoneme symbols it was trained on (that change alone took its mean over all lines from 0.488 to 0.227).
- This file covers English. German, Spanish, Portuguese and French have their own lines, references and method files (`method.<language>.md`); other languages are not measured.
