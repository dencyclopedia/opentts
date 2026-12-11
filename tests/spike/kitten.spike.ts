// Manual spike run: KittenTTS 2 nano (en, int8) with the Kokoro-style eSpeak front end, in Node.
// Run: pnpm exec vitest run --config vitest.spike.config.ts tests/spike/kitten.spike.ts
import { readFile, writeFile } from "node:fs/promises";
import { performance } from "node:perf_hooks";
import { it, expect } from "vitest";
import * as ort from "onnxruntime-web/wasm";
import { phonemize } from "phonemizer";
import { phonemizeFor } from "../../src/engines/kokoro/text";
import { selfCheck } from "../../src/core/selfcheck";
import { encodeWav } from "../../src/core/audio/wav";

const D = "/tmp/claude-0/s/610925668904/scratchpad/kt/";
it("speaks with Kitten nano en", async () => {
  ort.env.wasm.numThreads = 1;
  const vocab = JSON.parse(await readFile(D + "vocab.json", "utf8")) as Record<
    string,
    number
  >;
  const voice = new Float32Array(
    (await readFile(D + "eleanor.bin")).buffer.slice(0),
  );
  const t0 = performance.now();
  const sess = await ort.InferenceSession.create(
    new Uint8Array(await readFile(D + "kitten_tts_2_nano_en.onnx")),
    { executionProviders: ["wasm"] },
  );
  const loadMs = performance.now() - t0;
  console.log("inputs", sess.inputNames, "outputs", sess.outputNames);
  const text =
    "The quick brown fox jumps over the lazy dog. Open source speech runs right here in your browser.";
  const ph = (await phonemizeFor(text, "af_x", phonemize))!;
  const ids = [
    0,
    ...[...ph].map((c) => vocab[c]).filter((x) => x !== undefined),
    10,
    0,
  ];
  const style = voice.slice(
    Math.min(ids.length - 1, 509) * 256,
    Math.min(ids.length - 1, 509) * 256 + 256,
  );
  const t1 = performance.now();
  const r = await sess.run({
    input_ids: new ort.Tensor(
      "int64",
      BigInt64Array.from(ids, (x) => BigInt(x)),
      [1, ids.length],
    ),
    style: new ort.Tensor("float32", style, [1, 256]),
    speed: new ort.Tensor("float32", Float32Array.of(1), [1]),
  });
  const ms = performance.now() - t1;
  const wav = (r["waveform"] ?? r[sess.outputNames[0]!]!).data as Float32Array;
  const c = selfCheck(wav, 24000, { chars: text.length });
  await writeFile(D + "kitten.wav", encodeWav(wav, 24000));
  console.log(
    JSON.stringify({
      loadMs,
      ms,
      sec: wav.length / 24000,
      rtf: ms / 1000 / (wav.length / 24000),
      ok: c.ok,
      reasons: c.reasons,
      flat: c.metrics.flatness,
      rms: c.metrics.rms,
      ph,
    }),
  );
  expect(c.ok).toBe(true);
}, 300000);
