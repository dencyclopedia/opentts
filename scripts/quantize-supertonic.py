"""Make the 8-bit copy of Supertonic 3 that the site ships (docs/spikes/supertonic-3.md).
Usage: python3 scripts/quantize-supertonic.py [.models/supertonic-3/onnx]   # needs: pip install onnx numpy

Weights only: every large Conv, MatMul, Gemm and Gather weight is stored as int8 with one scale per
output channel. Cast and Mul nodes turn it back into float32, and ONNX Runtime folds those away while
it loads the model, so the arithmetic (and the speed) is that of the original; only the download shrinks.
Static assets may not exceed 25 MiB, so a larger file is cut into parts that the adapter joins.
Writes public/models/supertonic-3/<revision>/onnx/ and prints the manifest lines."""
import hashlib, os, re, sys
import numpy as np, onnx
from onnx import TensorProto, helper, numpy_helper

SRC = sys.argv[1] if len(sys.argv) > 1 else ".models/supertonic-3/onnx"
REV = re.search(r'REVISION = "(\w+)"', open("src/engines/supertonic/manifest.ts").read())[1]
OUT = f"public/models/supertonic-3/{REV}/onnx"
PART = 25 * 1024 * 1024 - 1
WEIGHTS = {("Conv", 1), ("MatMul", 1), ("Gemm", 1), ("Gather", 0)}
os.makedirs(OUT, exist_ok=True)

for name in ["duration_predictor", "text_encoder", "vector_estimator", "vocoder"]:
    m = onnx.load(f"{SRC}/{name}.onnx")
    g = m.graph
    use = {}
    for n in g.node:
        for i, x in enumerate(n.input):
            use.setdefault(x, set()).add((n.op_type, i))
    restore, tensors, signal, noise = [], [], 0.0, 0.0
    for t in g.initializer:
        u = use.get(t.name, set())
        if t.data_type != TensorProto.FLOAT or len(t.dims) < 2 or np.prod(t.dims) < 4096 or not u or not u <= WEIGHTS:
            tensors.append(t)
            continue
        w = numpy_helper.to_array(t)
        first = next(iter(u))[0] in ("Conv", "Gather")
        axes = tuple(range(1, w.ndim)) if first else tuple(range(w.ndim - 1))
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
    # OpenRAIL-M 4(c): a changed file says that it was changed.
    m.doc_string = "Modified: weights stored as 8-bit integers. Original: Supertone/supertonic-3, BigScience OpenRAIL-M."
    onnx.checker.check_model(m)
    data = m.SerializeToString()
    parts = [data[i : i + PART] for i in range(0, len(data), PART)]
    print(f"// {name}: weight signal-to-noise {10 * np.log10(signal / noise):.1f} dB")
    for i, p in enumerate(parts):
        file = f"onnx/{name}.int8.onnx" + (f".{i + 1}" if len(parts) > 1 else "")
        open(f"{OUT}/{os.path.basename(file)}", "wb").write(p)
        print(f'  {{ file: "{file}", bytes: {len(p)}, sha256: "{hashlib.sha256(p).hexdigest()}" }},')
