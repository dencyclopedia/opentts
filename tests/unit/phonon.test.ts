import { describe, expect, it } from "vitest";
import {
  PhononAdapter,
  type PhononInstance,
  type PhononModule,
} from "../../src/engines/phonon/adapter";
import { PHONON_FILES, PHONON_VOICES } from "../../src/engines/phonon/manifest";
import type { ModelStore } from "../../src/core/storage";

function fake() {
  const calls: {
    added: string[];
    texts: string[];
    load?: Record<string, unknown>;
  } = {
    added: [],
    texts: [],
  };
  const instance: PhononInstance = {
    sampleRate: 24000,
    device: "cpu",
    addVoice: async (name) => void calls.added.push(name),
    async *stream(text) {
      calls.texts.push(text);
      for (let i = 0; i < 3; i++)
        yield Float32Array.from(
          { length: 1920 },
          (_, k) => Math.sin(k / 9) * 0.3,
        );
    },
    dispose() {},
  };
  const pkg: PhononModule = {
    load: async (o) => ((calls.load = o), instance),
  };
  const store = {
    fetchModel: async (url: string) => ({ data: new ArrayBuffer(8), url }),
  } as unknown as ModelStore;
  const adapter = new PhononAdapter({
    loadPackage: async () => pkg,
    baseUrl: "https://example.test/m",
    runtimeBase: "https://example.test/rt",
    hasWebGPU: () => false,
    store,
    createBlobUrl: () => "blob:x",
  });
  return { adapter, calls };
}

describe("phonon manifest", () => {
  it("lists weights, tokenizer, config and 37 English voices with hashes", () => {
    expect(PHONON_VOICES).toHaveLength(37);
    expect(PHONON_FILES).toHaveLength(3 + 37);
    for (const f of PHONON_FILES) {
      expect(f.sha256).toMatch(/^[0-9a-f]{64}$/);
      expect(f.bytes).toBeGreaterThan(0);
    }
  });
});

describe("PhononAdapter", () => {
  it("refuses WebGPU when it is missing", async () => {
    const { adapter } = fake();
    const r = await adapter.load({
      device: "webgpu",
      onProgress() {},
      signal: new AbortController().signal,
    });
    expect(r).toMatchObject({ ok: false, reason: "unsupported" });
  });

  it("loads on one thread from given URLs only, then speaks chunk by chunk", async () => {
    const { adapter, calls } = fake();
    const r = await adapter.load({
      device: "wasm",
      onProgress() {},
      signal: new AbortController().signal,
    });
    expect(r).toEqual({ ok: true, device: "wasm" });
    expect(calls.load).toMatchObject({
      threads: 1,
      cache: false,
      device: "cpu",
    });
    expect(JSON.stringify(calls.load)).not.toContain("huggingface");
    const voice = PHONON_VOICES[0]!.id;
    const out: number[] = [];
    await adapter.speak(
      {
        text: "One short sentence. And a second one.",
        voiceId: voice,
        settings: {},
        signal: new AbortController().signal,
      },
      (c) => void out.push(c.audio.length),
    );
    expect(out.length).toBeGreaterThan(0);
    expect(out[0]).toBe(5760);
    expect(calls.added).toEqual([voice]);
  });
});
