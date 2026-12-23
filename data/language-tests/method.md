# Language tests

One voice per model reads two sets of text in its language, in a real browser (headless Chromium, WASM), with the settings the tool starts with.

- **Our own lines** (`lines.<lang>.json`, CC0): 12 or 13 short sentences per language that each hold one thing this language makes hard, such as Japanese dates, French numbers above 70 or Arabic digits. Every line lists the readings we accept. Where typing it another way could help, there is a rewritten version, and we test that too.
- **Everyday sentences:** ten sentences per language from the FLEURS test set (Google, CC BY 4.0), which also holds recordings of people reading them.
- **Listener:** a speech recogniser (Whisper large-v3-turbo, open weights, beam 5, temperature 0) writes down what it hears. It is not allowed to write digits, and for our Japanese lines no kanji, so it has to spell out the reading: "three thirty" and "half past three" stay different.
- **Right or wrong:** a line counts as right when what was heard matches an accepted reading after removing punctuation, capitals and spelling variants that sound the same. Near misses were read one by one; where only the recogniser's spelling differed, not the sound, the line counts as right and `accepted.json` says why.
- **Second listen:** without digits to write, the recogniser sometimes stops at a number, repeats itself or drops one of two equal words. So every line that looks wrong is heard once more after a sentence with number words in it, and the closer transcript counts. The rule is the same for every model and language (Japanese has its own second opinion, in ordinary spelling).
- **Misheard share:** on the everyday sentences, the share of words (Japanese and Korean: characters) that differ from the text. The recordings of people go through the same recogniser, because it also mishears people.
- **Listen for yourself:** a few lines hold two words that are spelled the same, or only a melody that differs. The recogniser cannot judge those, so we give the clips and no verdict.
- **Speed:** one model at a time on a shared cloud CPU with four cores, no graphics card, two everyday sentences each: seconds of work per second of speech.
- **Limits:** one voice per model and few lines, so a difference of one line means little. We wrote the lines and readings from published rules and dictionaries; no native speaker has reviewed them yet. A recogniser hears words, not whether a voice is pleasant or has a foreign accent.
- Scripts: `scripts/language-tests.ts` (audio), `scripts/language-score.py` (listening and scoring), `scripts/fetch-fleurs.py` (human recordings).
