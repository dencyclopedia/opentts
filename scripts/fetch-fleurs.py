"""Fetch the human recordings used as the baseline of the language tests: 25 sentences per language from
the FLEURS test split (Google, CC BY 4.0, https://huggingface.co/datasets/google/fleurs), one speaker each.
Usage: python3 scripts/fetch-fleurs.py   -> .models/language-tests/human/<lang>/<n>.wav"""
import os, tarfile, urllib.request

CODES = {"es": "es_419", "fr": "fr_fr", "de": "de_de", "pt": "pt_br", "it": "it_it", "ru": "ru_ru", "hi": "hi_in",
         "ja": "ja_jp", "ko": "ko_kr", "ar": "ar_eg"}
for lang, code in CODES.items():
    base = f"https://huggingface.co/datasets/google/fleurs/resolve/main/data/{code}"
    rows = {r[1]: r for r in (l.split("\t") for l in urllib.request.urlopen(f"{base}/test.tsv").read().decode().splitlines())}
    out, seen = f".models/language-tests/human/{lang}", set()
    os.makedirs(out, exist_ok=True)
    with tarfile.open(fileobj=urllib.request.urlopen(f"{base}/audio/test.tar.gz"), mode="r|gz") as t:
        for m in t:
            row = rows.get(os.path.basename(m.name))
            if not m.isfile() or not row or row[0] in seen:
                continue
            open(f"{out}/{len(seen)}.wav", "wb").write(t.extractfile(m).read())
            seen.add(row[0])
            if len(seen) == 25:
                break
    print(lang, len(seen))
