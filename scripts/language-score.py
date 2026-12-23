"""Score the language tests (docs/SITE-PLAN.md §3.5): an open speech recogniser writes down every clip
made by scripts/language-tests.ts, and we compare that with what a person would say. Usage:
    python3 scripts/language-score.py [--lang=ja,ko] [--score-only]   # needs: pip install faster-whisper jiwer
The human recordings come from FLEURS (test split, CC BY 4.0) and are read from
.models/language-tests/human/<lang>/<n>.wav; scripts/fetch-fleurs.py puts them there.
Transcripts are kept in .models/language-tests/heard.jsonl, so a stopped run goes on where it was.
Output: data/language-tests/results.<lang>.json. Method: data/language-tests/method.md."""
import datetime, glob, json, os, re, sys, unicodedata
import jiwer

ASR = "deepdml/faster-whisper-large-v3-turbo-ct2"  # Whisper large-v3-turbo (MIT), int8 on CPU
CACHE = ".models/language-tests/heard.jsonl"
DATA = "data/language-tests"
langs = next((a[7:].split(",") for a in sys.argv if a.startswith("--lang=")), None) or sorted(
    os.path.basename(f).split(".")[1] for f in glob.glob(f"{DATA}/clips.*.json"))
CHARS = ("ja", "ko")  # written without (reliable) spaces: count characters, not words
load = lambda p, d=None: json.load(open(p)) if os.path.exists(p) else d
is_everyday = lambda line: re.fullmatch(r"e\d+", line) is not None

heard = {}
if os.path.exists(CACHE):
    for row in open(CACHE):
        r = json.loads(row)
        heard[r["key"]] = r["heard"]

asr = ban = None
def transcribe(jobs):
    """Write down the clips we have not heard yet: (key, path, language, mode)."""
    global asr, ban
    todo = [j for j in jobs if j[0] not in heard]
    if not todo or "--score-only" in sys.argv:
        return
    if asr is None:
        from faster_whisper import WhisperModel
        asr = WhisperModel(ASR, device="cpu", compute_type="int8")
        # The recogniser likes to write "3:30" however it was read. Without digits (and, for Japanese,
        # without kanji) it has to spell out what it heard, so a wrong reading shows.
        text = {i: asr.hf_tokenizer.decode([i]) for i in range(50257)}
        digits = [i for i, t in text.items() if re.search(r"[0-9０-９٠-٩०-९$€£¥₽₩₹%°]", t)]
        kanji = [i for i, t in text.items() if re.search(r"[\u3400-\u9fff\u30a1-\u30faA-Za-z\ufffd々〇]", t)]
        ban = {"words": [-1] + digits, "kana": [-1] + digits + kanji}
    with open(CACHE, "a") as out:
        for key, path, l, mode in todo:
            seg, _ = asr.transcribe(path, language=l, beam_size=5, temperature=0, condition_on_previous_text=False,
                                    suppress_tokens=ban[mode])
            heard[key] = "".join(s.text for s in seg).strip()
            out.write(json.dumps({"key": key, "heard": heard[key]}, ensure_ascii=False) + "\n")
            out.flush()

def norm(s, l):
    s = unicodedata.normalize("NFKC", s).lower().replace("ё", "е").replace("ß", "ss")
    s = re.sub("[\u064b-\u0652\u0670\u0640\u0301\u093c]", "", unicodedata.normalize("NFD", s) if l in ("hi", "ru") else s)
    s = unicodedata.normalize("NFC", s)
    if l == "ar":
        s = re.sub("[أإآٱ]", "ا", s).replace("ى", "ي").replace("ة", "ه").replace("ؤ", "و").replace("ئ", "ي")
    if l == "hi":
        s = s.replace("ँ", "ं")
    s = "".join(c if unicodedata.category(c)[0] in "LMN" else " " for c in s)
    return re.sub(r"\s+", "" if l in CHARS else " ", s).strip()

def err(ref, hyp, l):
    r, h = norm(ref, l), norm(hyp, l)
    return min(1.0, (jiwer.cer if l in CHARS else jiwer.wer)(r, h)) if h else 1.0

mean = lambda xs: round(sum(xs) / len(xs), 3) if xs else None
accepted = load(f"{DATA}/accepted.json", {})
def read_right(l, model, line, suffix=""):
    """(error, right?) of one clip against every accepted spoken form."""
    k = f"{l}/{model}/{line['id']}{suffix}"
    refs = [*line["say"], *([line["fix"]] if suffix else [])]
    if not re.search(r"\d", line["text"]) and l != "ja":
        refs.append(line["text"])
    e = min(err(r, heard[k], l) for r in refs)
    return e, e == 0 or f"{model}/{line['id']}{suffix}" in accepted.get(l, {})

for l in langs:
    src, clips = load(f"{DATA}/lines.{l}.json"), load(f"{DATA}/clips.{l}.json")
    ev = {e["id"]: e["text"] for e in src["everyday"]}
    models = list(dict.fromkeys(c["model"] for c in clips))
    made = {(c["model"], c["line"]) for c in clips}
    mode = "kana" if l == "ja" else "words"
    clip = lambda m, i: f"public/models/language-tests/{l}/{m}/{i}.mp3"
    transcribe([(f"human/{l}/{e['id']}", f".models/language-tests/human/{l}/{e['recording']}.wav", l, "words") for e in src["everyday"]]
               + [(f"{l}/{m}/{i}", f".models/language-tests/{l}/{m}/{i}.mp3", l, "words") for m in models for i in ev]
               + [(f"{l}/{m}/{x['id']}", clip(m, x["id"]), l, mode) for m in models for x in src["lines"] if (m, x["id"]) in made])
    # The rewritten line is only worth hearing from a voice that got the first one wrong.
    wrong = [(m, x) for m in models for x in src["lines"] if "fix" in x and not x.get("ear")
             and ((m, x["id"]) not in made or (f"{l}/{m}/{x['id']}" in heard and not read_right(l, m, x)[1]))]
    transcribe([(f"{l}/{m}/{x['id']}-fix", clip(m, x["id"] + "-fix"), l, mode) for m, x in wrong])
    human = [err(t, heard[f"human/{l}/{i}"], l) for i, t in ev.items() if f"human/{l}/{i}" in heard]
    out_models, out_lines = [], []
    for line in src["lines"]:
        row = {"id": line["id"], "models": {}}
        for m in models:
            cell = row["models"][m] = {}
            for suffix, h, e, ok in (("", "heard", "err", "ok"), ("-fix", "fixHeard", "fixErr", "fixOk")):
                k = f"{l}/{m}/{line['id']}{suffix}"
                if suffix and (m, line) not in wrong:
                    continue
                if (m, line["id"] + suffix) not in made:  # the model stopped with an error on this text
                    cell.update({h: None, ok: False})
                elif k in heard:
                    x, y = read_right(l, m, line, suffix)
                    cell.update({h: heard[k], e: round(x, 3), ok: y})
        out_lines.append(row)
    judged = [x["id"] for x in src["lines"] if not x.get("ear")]
    for m in models:
        own = [r["models"][m] for r in out_lines if r["id"] in judged]
        timed = [c for c in clips if c["model"] == m and is_everyday(c["line"])]
        out_models.append({
            "model": m, "voice": next(c["voice"] for c in clips if c["model"] == m),
            "everyday": mean([err(t, heard[f"{l}/{m}/{i}"], l) for i, t in ev.items() if f"{l}/{m}/{i}" in heard]),
            "right": sum(bool(c.get("ok")) for c in own), "judged": len(own),
            "fixed": sum(bool(c.get("fixOk")) for c in own),
            "rtf": round(sum(c["rtf"] * c["seconds"] for c in timed) / sum(c["seconds"] for c in timed), 2) if timed else None})
    old = load(f"{DATA}/results.{l}.json", {})
    json.dump({"measured": old.get("measured") if "--score-only" in sys.argv and old else datetime.date.today().isoformat(),
               "asr": ASR, "unit": "characters" if l in CHARS else "words",
               "human": {"everyday": mean(human), "sentences": len(human)},
               "models": out_models, "lines": out_lines},
              open(f"{DATA}/results.{l}.json", "w"), indent=1, ensure_ascii=False)
    print(l, "human", mean(human), *[f"\n   {m['model']:20} everyday {m['everyday']} right {m['right']}/{m['judged']} +fix {m['fixed']} rtf {m['rtf']}" for m in out_models])
