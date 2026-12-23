"""Make the 8-bit copies of model files that the site ships (docs/spikes/8-bit-weights.md).
Usage: python3 scripts/quantize-weights.py [supertonic|piper|kokoro|pocket ...]   # needs: pip install onnx numpy
Reads the originals from .models/ (scripts/fetch-models.ts; Kokoro's onnx/model.onnx too), writes
public/models/<model>/<revision>/ and prints the manifest lines.

Weights only: every large weight is stored as int8 with one scale per channel. Cast and Mul nodes turn
it back into float32, and ONNX Runtime folds those away while it loads the model, so the arithmetic
(and the speed) is that of the original; only the download shrinks. Static assets may not exceed
25 MiB, so a larger file is cut into parts that the adapter joins."""
import glob, hashlib, os, re, sys
import numpy as np, onnx
from onnx import TensorProto, helper, numpy_helper

PART = 25 * 1024 * 1024 - 1
# Input positions that hold weights, and the axes that keep a scale of their own.
FIRST, SECOND, LAST = (0,), (1,), (-1,)
BASE = {("Conv", 1): FIRST, ("Gather", 0): FIRST, ("MatMul", 1): LAST, ("Gemm", 1): LAST}
MORE = {**BASE, ("MatMul", 0): LAST, ("ConvTranspose", 1): SECOND, ("LSTM", 1): (0, 1), ("LSTM", 2): (0, 1)}


def convert(src, weights, note):
    m = onnx.load(src)
    g = m.graph
    use = {}
    for n in g.node:
        for i, x in enumerate(n.input):
            use.setdefault(x, set()).add((n.op_type, i))
    restore, tensors, signal, noise = [], [], 0.0, 0.0
    for t in g.initializer:
        u = use.get(t.name, set())
        if t.data_type != TensorProto.FLOAT or len(t.dims) < 2 or np.prod(t.dims) < 4096 or not u or not u <= set(weights):
            tensors.append(t)
            continue
        w = numpy_helper.to_array(t)
        keep = {a % w.ndim for a in weights[sorted(u)[0]]}
        axes = tuple(i for i in range(w.ndim) if i not in keep)
        scale = np.abs(w).max(axis=axes, keepdims=True) / 127
        scale[scale == 0] = 1
        q = np.clip(np.round(w / scale), -127, 127).astype(np.int8)
        signal += float(np.sum(w**2))
        noise += float(np.sum((q * scale - w) ** 2))
        tensors += [numpy_helper.from_array(q, t.name + "_q"), numpy_helper.from_array(scale.astype(np.float32), t.name + "_s")]
        restore += [
            helper.make_node("Cast", [t.name + "_q"], [t.name + "_c"], to=TensorProto.FLOAT),
            helper.make_node("Mul", [t.name + "_c", t.name + "_s"], [t.name]),
        ]
    nodes = list(g.node)
    del g.node[:]
    g.node.extend(restore + nodes)
    del g.initializer[:]
    g.initializer.extend(tensors)
    m.doc_string = note  # the licences ask that a changed file says so
    onnx.checker.check_model(m)
    return m.SerializeToString(), 10 * np.log10(signal / noise)


def ship(src, folder, file, weights, note):
    data, snr = convert(src, weights, note)
    parts = [data[i : i + PART] for i in range(0, len(data), PART)]
    print(f"// {file}: {os.path.getsize(src) / 1e6:.1f} -> {len(data) / 1e6:.1f} MB, weight signal-to-noise {snr:.1f} dB")
    for i, p in enumerate(parts):
        name = file + (f".{i + 1}" if len(parts) > 1 else "")
        os.makedirs(os.path.dirname(f"{folder}/{name}"), exist_ok=True)
        open(f"{folder}/{name}", "wb").write(p)
        print(f'  {{ file: "{name}", bytes: {len(p)}, sha256: "{hashlib.sha256(p).hexdigest()}" }},')


def note(source, licence):
    return f"Modified: weights stored as 8-bit integers. Original: {source}, {licence}."


def revision(engine, pattern=r'REVISION = "(\w{40})"|revision (\w{40})|at (\w{40})|resolve/(\w{40})'):
    return next(x for x in re.search(pattern, open(f"src/engines/{engine}/manifest.ts").read()).groups() if x)


def supertonic():
    out = f"public/models/supertonic-3/{revision('supertonic')}"
    for name in ["duration_predictor", "text_encoder", "vector_estimator", "vocoder"]:
        ship(f".models/supertonic-3/onnx/{name}.onnx", out, f"onnx/{name}.int8.onnx", BASE, note("Supertone/supertonic-3", "BigScience OpenRAIL-M"))


def piper():
    out = "public/models/piper/b955d4c0b44d917ff51af8cd5710545f874ccc54"
    for src in sorted(glob.glob(".models/piper/*/*.onnx")):
        name = os.path.basename(src)[:-5]
        ship(src, out, f"{name}.int8.onnx", MORE, note(f"rhasspy/piper-voices {name}", "licence in the voice's model card"))


def kokoro():
    out = "public/models/kokoro-82m/1939ad2a8e416c0acfeecc08a694d14ef25f2231"
    ship(".models/kokoro-82m/onnx/model.onnx", out, "onnx/model.int8.onnx", MORE, note("hexgrad/Kokoro-82M (onnx-community export)", "Apache-2.0"))


def pocket():
    out = "public/models/pocket-tts/58a6d00cf13d239b6748cb0769f35c580a8f606c"
    for lang in ["", "de/", "it/", "pt/"]:
        for src, dst in [("text_conditioner", "text_conditioner"), ("mimi_decoder_int8", "mimi_decoder")]:
            ship(f".models/pocket-tts/{lang}{src}.onnx", out, f"{lang}{dst}.int8.onnx", MORE, note("Pocket TTS by Kyutai, ONNX export by KevinAHM", "CC-BY-4.0"))


for model in sys.argv[1:] or ["supertonic", "piper", "kokoro", "pocket"]:
    globals()[model]()
