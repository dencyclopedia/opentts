import { describe, expect, it } from "vitest";
import { parseNpy, parseNpz } from "../../src/engines/kitten/npz";
import {
  KittenAdapter,
  parseVoice,
  type OrtRuntime,
} from "../../src/engines/kitten/adapter";
import type { ModelStore } from "../../src/core/storage";
import {
  phonemizeKitten,
  shape,
  toMisaki,
  tokenizeKitten,
  trimFor,
} from "../../src/engines/kitten/text";
import {
  KITTEN_FILES,
  KITTEN_MINI_FILES,
  KITTEN_VOICES,
} from "../../src/engines/kitten/manifest";

function npy(values: number[], shape: number[]): Uint8Array {
  const header = `{'descr': '<f4', 'fortran_order': False, 'shape': (${shape.join(", ")}${shape.length === 1 ? "," : ""}), }`;
  const padded =
    header.padEnd(Math.ceil((header.length + 11) / 64) * 64 - 11, " ") + "\n";
  const out = new Uint8Array(10 + padded.length + values.length * 4);
  out.set([0x93, 0x4e, 0x55, 0x4d, 0x50, 0x59, 1, 0], 0);
  new DataView(out.buffer).setUint16(8, padded.length, true);
  out.set(new TextEncoder().encode(padded), 10);
  new Float32Array(out.buffer, 10 + padded.length, values.length).set(values);
  return out;
}

/** A stored (uncompressed) zip with the given entries. */
function zip(entries: Record<string, Uint8Array>): ArrayBuffer {
  const parts: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  for (const [name, data] of Object.entries(entries)) {
    const n = new TextEncoder().encode(name);
    const local = new Uint8Array(30 + n.length);
    const v = new DataView(local.buffer);
    v.setUint32(0, 0x04034b50, true);
    v.setUint32(18, data.length, true);
    v.setUint32(22, data.length, true);
    v.setUint16(26, n.length, true);
    local.set(n, 30);
    const c = new Uint8Array(46 + n.length);
    const cv = new DataView(c.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, n.length, true);
    cv.setUint32(42, offset, true);
    c.set(n, 46);
    parts.push(local, data);
    central.push(c);
    offset += local.length + data.length;
  }
  const dirSize = central.reduce((a, b) => a + b.length, 0);
  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(10, central.length, true);
  ev.setUint32(12, dirSize, true);
  ev.setUint32(16, offset, true);
  const all = [...parts, ...central, end];
  const buf = new Uint8Array(all.reduce((a, b) => a + b.length, 0));
  let p = 0;
  for (const a of all) {
    buf.set(a, p);
    p += a.length;
  }
  return buf.buffer;
}

describe("npz", () => {
  it("reads float32 arrays and their shape", () => {
    const a = parseNpy(npy([1, 2, 3, 4, 5, 6], [2, 3]));
    expect(a.shape).toEqual([2, 3]);
    expect(Array.from(a.data)).toEqual([1, 2, 3, 4, 5, 6]);
  });
  it("reads a stored zip of arrays by name", () => {
    const z = parseNpz(
      zip({ "anna.npy": npy([1, 2], [1, 2]), "paul.npy": npy([3, 4], [1, 2]) }),
    );
    expect(Object.keys(z)).toEqual(["anna", "paul"]);
    expect(Array.from(z["paul"]!.data)).toEqual([3, 4]);
  });
});

describe("text", () => {
  const vocab = { ",": 3, a: 5, b: 6 };
  it("wraps with pad and end ids and reads brackets as a comma", () => {
    expect(tokenizeKitten("a(b", vocab)).toEqual([0, 5, 3, 6, 10, 0]);
    expect(tokenizeKitten("az", vocab)).toEqual([0, 5, 10, 0]);
  });
  it("trims silence from the durations except at the start of the first chunk", () => {
    const d = [5, 1, 1, 4];
    expect(trimFor(110, d, true)).toEqual({ lead: 0, trail: 30 });
    expect(trimFor(110, d, false)).toEqual({ lead: 40, trail: 30 });
    expect(trimFor(10, [50], false)).toEqual({ lead: 0, trail: 0 });
  });
  it("fades the ends and clips", () => {
    const w = shape(new Float32Array(2000).fill(2), { lead: 0, trail: 0 });
    expect(w[0]).toBe(0);
    expect(w[1000]).toBe(1);
    expect(w.at(-1)).toBe(0);
  });
  it("phonemizes with the right eSpeak voice and folds marks", async () => {
    const calls: string[] = [];
    const ph = await phonemizeKitten("Hallo, Welt", "de", async (t, l) => {
      calls.push(`${t}|${l}`);
      return [`${t}̪-`];
    });
    expect(calls).toEqual(["Hallo|de", "Welt|de"]);
    expect(ph).toBe("Hallo, Welt");
  });
});

describe("English phonemes", () => {
  it("writes diphthongs, affricates, r-vowels and flaps the way Nano was trained", () => {
    expect(toMisaki("kwˈɪk bɹˈaʊn fˈɑːks dʒˈʌmps ˌoʊvɚ ðə lˈeɪzi")).toBe(
      "kwˈɪk bɹˈWn fˈɑks ʤˈʌmps ˌOvəɹ ðə lˈAzi",
    );
    expect(toMisaki("nˈɜːs wˈɔːɾɚ bˈɑːɾəl bˈʌʔn̩ kwˈaɪɚɹ bˈɔɪ")).toBe(
      "nˈɜɹs wˈɔTəɹ bˈɑTᵊl bˈʌtᵊn kwˈIəɹ bˈY",
    );
    expect(toMisaki("fˈoːɹ tʃˈɪldɹən")).toBe("fˈɔɹ ʧˈɪldɹən");
  });
  it("only does so for Nano: Mini was trained on eSpeak's symbols", async () => {
    const say = async () => ["lˈeɪzi"];
    expect(await phonemizeKitten("lazy", "en", say)).toBe("lˈAzi");
    expect(await phonemizeKitten("lazy", "en", say, "mini")).toBe("lˈeɪzi");
  });
});

describe("invalid samples from the model", () => {
  /** An engine whose first `bad` runs contain NaN. */
  const engine = async (bad: number) => {
    let runs = 0;
    const files: Record<string, ArrayBuffer> = {
      "vocab.json": new TextEncoder().encode('{"a":1,"b":2}')
        .buffer as ArrayBuffer,
      "kitten_tts_2_nano_en.onnx": new ArrayBuffer(8),
      "voices_en.npz": zip({
        "eleanor.npy": npy(new Array<number>(512).fill(0), [2, 256]),
      }),
    };
    const adapter = new KittenAdapter({
      baseUrl: "http://x",
      loadPhonemizer: async () => async (t) => [t],
      loadRuntime: async () =>
        ({
          Tensor: class {
            constructor(
              readonly type: string,
              readonly data: unknown,
              readonly dims: number[],
            ) {}
          },
          InferenceSession: {
            create: async () => ({
              run: async () => {
                const wav = new Float32Array(4000).fill(0.5);
                if (++runs <= bad) wav.fill(NaN, 2000);
                return {
                  waveform: { data: wav },
                  durations: { data: [1, 8, 1] },
                };
              },
            }),
          },
        }) as unknown as OrtRuntime,
      store: {
        fetchModel: async (url: string) => ({
          data: files[url.split("/").pop()!]!,
        }),
      } as unknown as ModelStore,
    });
    const signal = new AbortController().signal;
    const r = await adapter.load({
      device: "wasm",
      onProgress: () => undefined,
      signal,
    });
    expect(r.ok).toBe(true);
    let audio = new Float32Array(0);
    await adapter.speak(
      { text: "ab", voiceId: "en-eleanor", settings: {}, signal },
      (c) => void (audio = c.audio as Float32Array<ArrayBuffer>),
    );
    return { runs, audio };
  };
  it("runs the chunk again instead of going silent", async () => {
    const { runs, audio } = await engine(1);
    expect(runs).toBe(2);
    expect(audio[3000]).toBe(0.5);
  });
  it("gives up after three runs and never returns NaN", async () => {
    const { runs, audio } = await engine(99);
    expect(runs).toBe(3);
    expect(audio.every(Number.isFinite)).toBe(true);
    expect(audio[1000]).toBe(0.5);
  });
});

describe("what the engine downloads", () => {
  const fetched = async (voiceId?: string) => {
    const names: string[] = [];
    const adapter = new KittenAdapter({
      baseUrl: "http://x",
      loadPhonemizer: async () => async (t) => [t],
      loadRuntime: async () =>
        ({
          InferenceSession: { create: async () => ({}) },
        }) as unknown as OrtRuntime,
      store: {
        fetchModel: async (url: string) => {
          const f = url.split("/").pop()!;
          names.push(f);
          return {
            data: f.endsWith(".json")
              ? new TextEncoder().encode("{}").buffer
              : f.endsWith(".npz")
                ? zip({ "a.npy": npy([0], [1, 1]) })
                : new ArrayBuffer(8),
          };
        },
      } as unknown as ModelStore,
    });
    const r = await adapter.load({
      device: "wasm",
      onProgress: () => undefined,
      ...(voiceId ? { voiceId } : {}),
    });
    expect(r.ok).toBe(true);
    return names;
  };
  it("is only the language of the voice that will speak, English when none is named", async () => {
    expect(await fetched("de-anna")).toEqual([
      "vocab.json",
      "kitten_tts_2_nano_de.onnx",
      "voices_de.npz",
    ]);
    expect(await fetched()).toEqual([
      "vocab.json",
      "kitten_tts_2_nano_en.onnx",
      "voices_en.npz",
    ]);
  });
});

describe("voices and manifest", () => {
  it("parses voice ids", () => {
    expect(parseVoice("de-anna")).toEqual({ lang: "de", key: "anna" });
    expect(parseVoice("xx-anna")).toBeNull();
    expect(parseVoice("en")).toBeNull();
  });
  it("lists 37 voices and 17 files with hashes", () => {
    expect(Object.values(KITTEN_VOICES).flat()).toHaveLength(37);
    expect(KITTEN_FILES).toHaveLength(17);
    for (const f of KITTEN_FILES) expect(f.sha256).toMatch(/^[0-9a-f]{64}$/);
  });
});

describe("Mini variant", () => {
  it("accepts the Mini-only languages only for Mini", () => {
    expect(parseVoice("da-freja")).toBeNull();
    expect(parseVoice("da-freja", "mini")).toEqual({
      lang: "da",
      key: "freja",
    });
    expect(parseVoice("ja-yuki", "mini")).toBeNull();
  });
  it("lists the Mini files with hashes: model, vocabulary, 15 voice packs", () => {
    expect(KITTEN_MINI_FILES).toHaveLength(17);
    for (const f of KITTEN_MINI_FILES)
      expect(f.sha256).toMatch(/^[0-9a-f]{64}$/);
  });
  it("uses the eSpeak voice of the new languages and the vendor folds", async () => {
    const calls: string[] = [];
    const ph = await phonemizeKitten(
      "’Hej’ gå",
      "da",
      async (t, l) => {
        calls.push(`${t}|${l}`);
        return ["g" + t];
      },
      "mini",
    );
    expect(calls).toEqual(["Hej gå|da"]);
    expect(ph).toBe("ɡHej ɡå");
  });
  it("turns the Hindi danda into a full stop and flaps into ɽ", async () => {
    const seen: string[] = [];
    const ph = await phonemizeKitten(
      "ठीक है।",
      "hi",
      async (t) => {
        seen.push(t);
        return ["bar.h", "kar.a"];
      },
      "mini",
    );
    expect(seen.join("|")).toContain("है");
    expect(seen.join("|")).not.toContain("।");
    expect(ph).toContain("ɽ");
  });
});
