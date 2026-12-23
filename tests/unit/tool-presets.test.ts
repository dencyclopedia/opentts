import { modelBytes, shown } from "../../src/content/data";
import { describe, expect, it } from "vitest";
import { pickInitial } from "../../src/tool/browser";
import {
  catalogFromRegistry,
  typicalDownloadBytes,
  voiceWeightUrl,
} from "../../src/tool/catalog";

const voice = (id: string, languages: string[], tested: string[]) => ({
  id,
  name: id,
  languages,
  accent: null,
  gender: "female",
  commercialUse: true,
  sample: null,
  tested,
});
const model = (id: string, voices: ReturnType<typeof voice>[]) =>
  ({ id, name: id, voices }) as never;

const catalog = [
  model("a", [voice("a1", ["en-US"], ["en"]), voice("a2", ["es"], ["es"])]),
  model("b", [voice("b1", ["de"], ["de"]), voice("b2", ["en-GB"], ["en"])]),
];
const kv = (v: string | null) => ({
  getItem: () => v,
  setItem: () => undefined,
  removeItem: () => undefined,
});

describe("pickInitial presets", () => {
  it("a model page opens on its own model, even if another voice was remembered", () => {
    expect(pickInitial(catalog, null, kv("a:a1"), { modelId: "b" })).toEqual({
      modelId: "b",
      voiceId: "b1",
    });
  });
  it("keeps the remembered voice when it belongs to the preset model", () => {
    expect(pickInitial(catalog, null, kv("b:b2"), { modelId: "b" })).toEqual({
      modelId: "b",
      voiceId: "b2",
    });
  });
  it("a language page picks a voice tested in that language", () => {
    expect(pickInitial(catalog, null, kv(null), { language: "de" })).toEqual({
      modelId: "b",
      voiceId: "b1",
    });
    expect(pickInitial(catalog, null, kv(null), { language: "es" })).toEqual({
      modelId: "a",
      voiceId: "a2",
    });
  });
  it("keeps a remembered voice that already speaks the page language", () => {
    expect(pickInitial(catalog, null, kv("a:a2"), { language: "es" })).toEqual({
      modelId: "a",
      voiceId: "a2",
    });
  });
  it("the English page and an explicit voice parameter ignore presets", () => {
    expect(pickInitial(catalog, null, kv(null), { language: "en" })).toEqual({
      modelId: "a",
      voiceId: "a1",
    });
    expect(pickInitial(catalog, "b:b2", kv(null), { modelId: "a" })).toEqual({
      modelId: "b",
      voiceId: "b2",
    });
  });
});

describe("typicalDownloadBytes", () => {
  const w = (variant: string, bytes: number) => ({ variant, bytes });
  it("counts one runtime variant, the config and one voice, not every alternative", () => {
    expect(
      typicalDownloadBytes({
        family: "kokoro",
        weights: [
          w("wasm-int8", 90),
          w("webgpu-fp32", 300),
          w("config", 1),
          w("voice", 5),
          w("voice", 7),
        ],
      }),
    ).toBe(96);
    expect(
      typicalDownloadBytes({
        family: "kitten",
        weights: [
          w("config", 1),
          w("wasm-int8-en", 17),
          w("wasm-int8-de", 18),
          w("voices-en", 5),
          w("voices-de", 2),
        ],
      }),
    ).toBe(20);
    expect(
      typicalDownloadBytes({
        family: "piper",
        weights: [
          w("voice-model", 60),
          w("voice-model", 90),
          w("voice-config", 1),
        ],
      }),
    ).toBe(61);
  });
  it("adds up every file a first run needs, for the pages too", () => {
    const size = (id: string) =>
      modelBytes(shown.find((m) => m.id === id)!).min / 1e6;
    // Measured in a browser on the live site, 2026-12-22 (MB, model files and voice).
    // Supertonic: 8-bit files since 2026-12-23 (398 MB before).
    expect(size("supertonic-3")).toBeGreaterThan(100);
    expect(size("supertonic-3")).toBeLessThan(110);
    expect(size("kitten-tts-2-mini")).toBeGreaterThan(80);
    expect(size("kitten-tts-2-nano")).toBeGreaterThan(18);
    expect(size("kokoro-82m")).toBeGreaterThan(80);
    expect(size("piper")).toBeLessThan(18);
    expect(size("pocket-tts")).toBeLessThan(110);
    for (const m of shown) {
      const b = modelBytes(m);
      expect(b.min, m.id).toBeGreaterThan(1e6);
      expect(b.max, m.id).toBeGreaterThanOrEqual(b.min);
    }
  });
  it("knows the graphics-card download, only where it is another file", () => {
    const big = catalogFromRegistry().filter((m) => m.gpuBytes);
    expect(big.map((m) => m.id)).toEqual(["kokoro-82m"]);
    // All four parts of our 8-bit copy, tokenizer and a voice.
    expect(big[0]!.gpuBytes! / 1e6).toBeCloseTo(83.4, 0);
  });
  it("finds the file that belongs to one voice, and only for engines that have one", () => {
    const url = (model: string, voiceId: string) =>
      voiceWeightUrl(
        catalogFromRegistry().find((m) => m.id === model)!,
        voiceId,
      )
        ?.split("/")
        .slice(-2)
        .join("/");
    expect(url("piper", "de_DE-thorsten-medium")).toMatch(
      /\/de_DE-thorsten-medium\.int8\.onnx$/,
    );
    expect(url("kitten-tts-2-nano", "de-anna")).toMatch(/_nano_de\.onnx$/);
    expect(url("pocket-tts", "default-de")).toBe("de/flow_lm_main_int8.onnx");
    expect(url("pocket-tts", "alba")).toMatch(/\/flow_lm_main_int8\.onnx$/);
    expect(url("pocket-tts", "alba")).not.toMatch(/^(de|it|pt)\//);
    expect(url("kokoro-82m", "af_heart")).toBeUndefined();
    // A visitor who only has the old full-size files still has to download the 8-bit model.
    expect(url("supertonic-3", "F1")).toBe("onnx/vector_estimator.int8.onnx.1");
  });
  it("every shown model has a download size of at least a few MB", () => {
    for (const m of catalogFromRegistry())
      expect(m.bytes).toBeGreaterThan(1_000_000);
  });
});
