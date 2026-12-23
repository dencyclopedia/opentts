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

## Second pass on Russian (2026-12-23)

The first Russian rules looked mostly at the ending of the next word. Read against Russian text we had not written, they got many ordinary phrases wrong: "до 1 метра", "к 11 годам", "в возрасте 16 лет", "в 5 классе", "в 82 км от", "17 в.", "с 1 по 9 мая". `ru.ts` was rewritten and now sits on real case tables (`ru-forms.ts`): all six cases of the numbers, currencies, units and scale words, chosen from the preposition or verb before and the adjective and noun after.

- **Reference:** 244,613 sentence pairs (digits and words) from [a public Russian normalisation set](https://huggingface.co/datasets/kenenbek/gemma-russian-normalization-dataset). It states no licence, so it was used on the development machine only; nothing of it is in the repository or on the site.
- **Score on 11,987 held-back sentences with numbers, every number as in the reference:** 74.5 % before, 77.9 % after. The reference is itself often wrong ("в возрасте тринадцать лет", "от 5 до шесть"), so neither figure is an accuracy. In 75 sampled sentences that matched before and no longer do, the new reading was right in all but one, and that one is fixed.
- **Reading by hand:** of 93 random held-back sentences, six had something wrong; three of those were fixed afterwards.
- **Our own sentences:** 184 everyday Russian sentences are now unit tests. The old rules got 114 of the first 183 right. Many were added because something failed, so this shows what changed, not how good the rules are.
- **Crash test:** 320,000 random strings of numbers, units and signs over all languages. It found two crashes, both fixed: Russian numbers above a quadrillion and German "0." before a noun.
- The lines of the Russian language test read exactly as before, so its clips and scores stand.

## Known gaps

- No native speaker has reviewed the rules [Unverified].
- Russian: the case is chosen from the words next to the number, not from a full reading of the sentence. Still wrong or left alone: a lone year after a noun ("по переписи 2002"), a number in brackets after a preposition, a unit cut off from its number by a bracket. A stand-alone date is read in the genitive ("двадцать четвёртого июня"), also where a heading would take the nominative.
- German, Spanish, Portuguese and French gender comes from word lists and endings; rare nouns can get the wrong article or number form.
- Hindi: 3:2 is read तीन अनुपात दो; model names such as 802.11g are read as a decimal in every language.
- Korean and Japanese: only common counters are known. Others get the Sino-Korean or the plain reading.
- Arabic: numbers agree with the noun in gender for common nouns only; case endings are not written.
- Spanish and Portuguese prices use the reading of the symbol typed; `$` is read as dólares unless the text names another currency.
