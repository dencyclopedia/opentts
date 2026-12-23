# Spike: writing numbers out in words

Our language tests (`data/language-tests/`) showed that the voices read words well and digits badly. The site therefore rewrites digits before the voice sees them, in the visitor's browser, for all ten non-English language codes (English already had this).

## How

- `src/core/normalize/<lang>.ts`, one file per language, on shared helpers (`shared.ts`). Cardinals come from `n2words` (MIT). Gender, case, ordinals, counters and abbreviations are our own rules, because they depend on the words around the number.
- Covered: grouped and decimal numbers, prices, percentages, dates, years, clock times, ordinals, Roman numerals after kings, popes and centuries, units, phone numbers (digit by digit or in pairs, as the language does), ranges, scores, common abbreviations, spelled-out acronyms.
- What the visitor typed stays on the screen. Only the text handed to the voice changes; the word highlight follows the original.
- The sentence splitter knows the abbreviations and ordinals of each language, so "am 3. Oktober" is one sentence.

## How it was checked

- `tests/unit/normalize-languages.test.ts`: a table of inputs and hand-checked outputs per language.
- The rules were written with our own test lines in view. To see how they do on text they were not written for, we ran them on about 960 sentences with digits from FLEURS (CC BY 4.0, not in the repository), read the output and fixed what was wrong. That is a check by reading, not a score.
- The voices were recorded again and scored (`data/language-tests/method.md`).

## Known gaps

- No native speaker has reviewed the rules [Unverified].
- Russian: the case of a number is chosen from the preposition and the noun next to it. Longer constructions can get the wrong ending.
- German, Spanish, Portuguese and French gender comes from word lists and endings; rare nouns can get the wrong article or number form.
- Hindi: 3:2 is read तीन अनुपात दो; model names such as 802.11g are read as a decimal in every language.
- Korean and Japanese: only common counters are known. Others get the Sino-Korean or the plain reading.
- Arabic: numbers agree with the noun in gender for common nouns only; case endings are not written.
- Spanish and Portuguese prices use the reading of the symbol typed; `$` is read as dólares unless the text names another currency.
