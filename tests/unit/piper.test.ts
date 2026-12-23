import { describe, expect, it } from "vitest";
import {
  PiperAdapter,
  phonemesToIds,
  type OrtRuntime,
} from "../../src/engines/piper/adapter";
import { PIPER_VOICES } from "../../src/engines/piper/manifest";
import type { ModelStore } from "../../src/core/storage";

describe("phonemesToIds", () => {
  const map = { "^": [1], $: [2], _: [0], a: [10], b: [11], "́": [12] };
  it("adds BOS, a pad after each phoneme and EOS", () => {
    expect(phonemesToIds("ab", map)).toEqual([1, 10, 0, 11, 0, 2]);
  });
  it("drops symbols the voice has no id for", () => {
    expect(phonemesToIds("axb", map)).toEqual([1, 10, 0, 11, 0, 2]);
  });
  it("decomposes characters first (NFD)", () => {
    expect(phonemesToIds("á", map)).toEqual([1, 10, 0, 12, 0, 2]);
  });
});

describe("manifest", () => {
  it("lists hashed model and config files for commercially usable voices", () => {
    expect(PIPER_VOICES.length).toBeGreaterThanOrEqual(9);
    for (const v of PIPER_VOICES) {
      expect(v.model.sha256).toMatch(/^[0-9a-f]{64}$/);
      expect(v.config.sha256).toMatch(/^[0-9a-f]{64}$/);
      expect(v.model.file).toBe(`${v.id}.int8.onnx`);
    }
  });
});

describe("PiperAdapter", () => {
  it("speaks sentence by sentence with the voice's scales and downloads the voice once", async () => {
    const fetched: string[] = [];
    const runs: { input: number; scales: number[] }[] = [];
    const config = {
      audio: { sample_rate: 22050 },
      espeak: { voice: "en" },
      inference: { noise_scale: 0.5, length_scale: 1, noise_w: 0.3 },
      num_speakers: 1,
      phoneme_id_map: { "^": [1], $: [2], _: [0], a: [5], ".": [6] },
    };
    class T {
      constructor(
        readonly type: string,
        readonly data: ArrayLike<number | bigint>,
        readonly dims: number[],
      ) {}
    }
    const ort = {
      Tensor: T,
      InferenceSession: {
        create: async () => ({
          inputNames: ["input", "input_lengths", "scales"],
          run: async (f: Record<string, T>) => {
            runs.push({
              input: f["input"]!.dims[1]!,
              scales: Array.from(f["scales"]!.data as Float32Array),
            });
            return {
              output: new T(
                "float32",
                Float32Array.of(0.1, -0.2, 0.05),
                [1, 3],
              ),
            };
          },
        }),
      },
    } as unknown as OrtRuntime;
    const removed: string[] = [];
    const store = {
      remove: async (url: string) => removed.push(url) > 0,
      fetchModel: async (url: string) => {
        fetched.push(url);
        return {
          data: url.endsWith(".json")
            ? new TextEncoder().encode(JSON.stringify(config)).buffer
            : url.endsWith("base.pack")
              ? Uint8Array.from([2, 0, 0, 0, 91, 93]).buffer // an empty pack: "[]"
              : new ArrayBuffer(8),
        };
      },
    } as unknown as ModelStore;
    const ph: string[][] = [];
    const adapter = new PiperAdapter({
      loadRuntime: async () => ort,
      baseUrl: "https://example.test/p",
      store,
      espeak: {
        baseUrl: "https://example.test/e",
        store,
        loadFactory: async () => async () => ({
          HEAP16: new Int16Array(0),
          FS: { mkdir() {}, writeFile() {} },
          ccall(
            name: string,
            _r: string,
            _a: string[],
            v: (string | number)[],
          ) {
            if (name === "ph_text_p") {
              ph.push([String(v[0])]);
              return "aa.\naa.\n";
            }
            return name === "ph_init" ? 22050 : 0;
          },
        }),
      },
    });
    const load = await adapter.load({
      device: "wasm",
      onProgress() {},
      signal: new AbortController().signal,
    });
    expect(load).toEqual({ ok: true, device: "wasm" });
    const out: { n: number; sr: number }[] = [];
    const settings = { speed: 2 };
    for (let i = 0; i < 2; i++)
      await adapter.speak(
        {
          text: "Hello there.",
          voiceId: PIPER_VOICES[0]!.id,
          settings,
          signal: new AbortController().signal,
        },
        (c) => void out.push({ n: c.audio.length, sr: c.sampleRate }),
      );
    expect(out).toHaveLength(2);
    expect(out[0]!.sr).toBe(22050);
    // two sentences of 3 samples plus the gap between them
    expect(out[0]!.n).toBe(3 + Math.round(0.15 * 22050) + 3);
    expect(runs[0]!.input).toBe(8);
    expect(runs[0]!.scales[0]).toBeCloseTo(0.5, 5);
    expect(runs[0]!.scales[1]).toBeCloseTo(0.5, 5);
    expect(runs[0]!.scales[2]).toBeCloseTo(0.3, 5);
    // the model and its config were fetched once for two calls
    expect(fetched.filter((u) => u.endsWith(".onnx"))).toHaveLength(1);
    // The full-size file from before leaves the visitor's cache.
    expect(removed).toEqual([
      "https://example.test/p/en_US-ljspeech-medium.onnx",
    ]);
  });
});
