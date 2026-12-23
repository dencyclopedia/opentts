"""Accuracy lab (BUILD.md step 12c): transcribe the tricky-text clips with an open ASR model and
score word error rate against the expected spoken form. Usage:
    python3 scripts/asr-wer.py [--lang=de|es|pt|fr] [modelId ...]   # needs: pip install faster-whisper jiwer num2words
With model ids, only those are scored and the other models' rows are kept.
Output: data/accuracy/results.json, data/accuracy/method.md, and transcripts in data/tricky/."""
import json, re, datetime, sys
from num2words import num2words
from faster_whisper import WhisperModel
import jiwer

LANG = next((a[7:] for a in sys.argv if a.startswith("--lang=")), "en")  # de, es, pt, fr: multilingual `small`
DE = LANG != "en"
SUF = f".{LANG}" if DE else ""
MODEL = "small" if DE else "small.en"  # Systran/faster-whisper-small(.en), MIT; int8 on CPU. See method.md.
lines = {l["id"]: l for l in json.load(open(f"data/tricky/lines{SUF}.json"))["lines"]}
clips = json.load(open(f"data/tricky/clips{SUF}.json"))
ONLY = [a for a in sys.argv[1:] if not a.startswith("--")]
last = json.load(open(f"data/accuracy/results{SUF}.json")) if ONLY else {"measured": datetime.date.today().isoformat(), "lines": []}
kept = [r for r in last["lines"] if r["model"] not in ONLY]
if ONLY:
    clips = [c for c in clips if c["model"] in ONLY]
asr = WhisperModel(MODEL, device="cpu", compute_type="int8")

def digits_to_words(s: str) -> str:
    """Whisper writes numbers as digits; our references spell them out. Convert the common shapes."""
    s = re.sub(r"\$\s?([\d,]+)\.(\d\d)\b", lambda m: f"{num2words(int(m[1].replace(',', '')))} dollars and {num2words(int(m[2]))} cents", s)
    s = re.sub(r"\$\s?([\d,]+)", lambda m: f"{num2words(int(m[1].replace(',', '')))} dollars", s)
    s = re.sub(r"(\d+)\s?%", lambda m: f"{num2words(int(m[1]))} percent", s)
    s = re.sub(r"\b(\d{1,2}):(\d\d)\b", lambda m: num2words(int(m[1])) + ("" if m[2] == "00" else " " + (("oh " if m[2][0] == "0" else "") + num2words(int(m[2])))), s)
    s = re.sub(r"\b(\d+)(st|nd|rd|th)\b", lambda m: num2words(int(m[1]), to="ordinal"), s)
    s = re.sub(r"\b(1[1-9]\d\d|20\d\d)s\b", lambda m: num2words(int(m[1]), to="year") + "s", s)
    s = re.sub(r"\b(1[1-9]\d\d|20\d\d)\b", lambda m: num2words(int(m[1]), to="year"), s)
    s = re.sub(r"\b(\d+)\.(\d+)\b", lambda m: num2words(int(m[1])) + " point " + " ".join(num2words(int(d)) for d in m[2]), s)
    s = re.sub(r"\b\d+\b", lambda m: num2words(int(m[0])), s)
    return s

CFG = {  # num2words code, currency words (unit, and, cents), decimal word
    "de": ("de", ("euro", "und", "cent"), "komma"),
    "es": ("es", ("euros", "con", "céntimos"), "coma"),
    "pt": ("pt_BR", ("reais", "e", "centavos"), "vírgula"),
    "fr": ("fr", ("euros", "et", "centimes"), "virgule"),
}

def digits_to_words_x(s: str) -> str:
    """Other languages: the references spell numbers out; convert what the recogniser writes as digits."""
    code, (unit, and_, cents), dec = CFG[LANG]
    n = lambda x, **k: num2words(int(x), lang=code, **k)
    s = re.sub(r"(?<=\d)[\s\u00a0\u202f](?=\d{3}\b)", "", s)
    amount = r"(\d+(?:\.\d{3})*)"
    s = re.sub(rf"(?:R\$\s?){amount},(\d\d)\b", lambda m: f"{n(m[1].replace('.', ''))} {unit} {and_} {n(m[2])} {cents}", s)
    s = re.sub(rf"{amount},(\d\d)\s?(?:€|euros?)", lambda m: f"{n(m[1].replace('.', ''))} {unit} {and_} {n(m[2])} {cents}", s, flags=re.I)
    s = re.sub(rf"{amount}\s?(?:€|euros?)", lambda m: f"{n(m[1].replace('.', ''))} {unit}", s, flags=re.I)
    if LANG == "de":
        s = re.sub(r"\b(1[1-9]\d\d|20\d\d)\b", lambda m: n(m[1], to="year"), s)
        months = "januar|februar|märz|april|mai|juni|juli|august|september|oktober|november|dezember"
        s = re.sub(rf"\b(\d{{1,2}})\.\s?(?=(?:{months})\b)", lambda m: n(m[1], to="ordinal") + "n ", s, flags=re.I)
        s = re.sub(r"\b(\d{1,2}):(\d\d)(?:\s?uhr)?\b", lambda m: n(m[1]) + " uhr" + ("" if m[2] == "00" else " " + n(m[2])), s, flags=re.I)
    s = re.sub(r"\b(\d+),(\d+)\b", lambda m: n(m[1]) + f" {dec} " + " ".join(n(d) for d in m[2]), s)
    s = re.sub(r"\d+(?:\.\d{3})*", lambda m: n(m[0].replace(".", "")), s)
    return s

def norm_x(s: str) -> str:
    s = s.lower().replace("-", " ").replace("'", " ").replace("\u2019", " ")
    s = re.sub(r"[^\w ]+", " ", s).replace("_", " ")
    return re.sub(r"\s+", " ", s).strip()

def norm(s: str) -> str:
    s = s.lower().replace("-", " ")
    s = re.sub(r"[^a-z0-9' ]+", " ", s).replace("'", "")
    return re.sub(r"\s+", " ", s).strip()

rows = []
for c in clips:
    segs, _ = asr.transcribe(f".models/{c['file']}", language=LANG, beam_size=5, temperature=0)
    heard = " ".join(s.text.strip() for s in segs)
    ref = (norm_x if DE else norm)(lines[c["line"]]["expected"])
    hyp = (norm_x(digits_to_words_x(heard)) if DE else norm(digits_to_words(heard)))
    wer = jiwer.wer(ref, hyp) if hyp else 1.0
    rows.append({"model": c["model"], "line": c["line"], "category": lines[c["line"]]["category"],
                 "heard": heard, "wer": round(wer, 3), "flag": wer > 0.3, "file": c["file"], "seconds": c["seconds"]})
    print(c["model"], c["line"], round(wer, 3), file=sys.stderr)

order = [c["model"] for c in json.load(open(f"data/tricky/clips{SUF}.json"))]
rows = sorted(kept + rows, key=lambda r: order.index(r["model"]))
cats = sorted({r["category"] for r in rows}); models = sorted({r["model"] for r in rows})
table = []
for m in models:
    for cat in cats:
        sel = [r for r in rows if r["model"] == m and r["category"] == cat]
        table.append({"model": m, "category": cat, "lines": len(sel), "meanWer": round(sum(r["wer"] for r in sel) / len(sel), 3), "reliable": cat != "abbreviations"})
import os
os.makedirs("data/accuracy", exist_ok=True)
json.dump({"measured": last["measured"],  # the oldest number in the file
            "asr": MODEL, "cells": table, "lines": rows},
          open(f"data/accuracy/results{SUF}.json", "w"), indent=1, ensure_ascii=False)
if DE:
    print("done", len(rows))
    sys.exit(0)
open("data/accuracy/method.md", "w").write(f"""# Accuracy lab

Round trip: the model reads a fixed English line, an open speech recogniser transcribes it, and we score the word error rate (WER) against the spoken form we expect.

- **ASR:** `{MODEL}` through faster-whisper (CTranslate2, int8, CPU), greedy-ish (beam 5, temperature 0), English. Whisper models are MIT-licensed. A small model was chosen so the lab runs in a CI-sized machine; it makes recognition errors of its own, so **WER here is a relative signal between models, not an absolute quality score**. The recogniser can also "fix" a mispronunciation from context.
- **Lines:** 20 lines in 5 categories (numbers, dates, names, abbreviations, long sentences) in `data/tricky/lines.json`. Four lines per category: **cell means rest on 4 lines each, so differences of a few points are noise.**
- **Reference:** one accepted spoken form per line, chosen by us. A correct but different reading (for example "twenty twenty seven" vs "two thousand twenty seven") counts as errors. Both sides are lower-cased, punctuation removed; digits in the transcript are first spelled out (numbers, ordinals, years, decimals, percentages, dollar amounts, clock times) with num2words, because the recogniser writes numbers as digits. Forms the conversion does not cover (for example 17:30 read as "five thirty") still count as errors.
- **Voices:** one English voice per model (see `data/tricky/clips.json`), WASM, rendered by `scripts/tricky-lab.ts`.
- **Abbreviations are not a reliable score here** (`reliable: false` in the results): the recogniser writes "FDA" or "a.m." as one token while a model that reads letter by letter produces separate letters, so WER mostly measures the transcript format. Judge that category by listening to the flagged clips.
- **Flag:** a line with WER above 0.3 is flagged for a human to listen to.
- **Dates:** the file's date is that of its oldest rows. All models were rendered and scored again on 2026-12-23 after two corrections: English numbers, dates, times and ranges are now written out before any model reads them, and KittenTTS 2 Nano gets the phoneme symbols it was trained on (that change alone took its mean over all lines from 0.488 to 0.227).
- This file covers English. German, Spanish, Portuguese and French have their own lines, references and method files (`method.<language>.md`); other languages are not measured.
""")
print("done", len(rows))
