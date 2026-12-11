import { describe, expect, it } from "vitest";
import { ESPEAK_DICT, ESPEAK_FILES } from "../../src/engines/espeak/manifest";
import {
  createEspeakPhonemizer,
  openEspeak,
  unpack,
  type EspeakRuntime,
} from "../../src/engines/espeak/phonemizer";
import type { ModelStore } from "../../src/core/storage";

function pack(files: Record<string, string>): ArrayBuffer {
  const enc = new TextEncoder();
  const entries = Object.entries(files).map(([path, c]) => ({
    path,
    bytes: enc.encode(c),
  }));
  const index = enc.encode(
    JSON.stringify(
      entries.map((e) => ({ path: e.path, size: e.bytes.length })),
    ),
  );
  const out = new Uint8Array(
    4 + index.length + entries.reduce((n, e) => n + e.bytes.length, 0),
  );
  new DataView(out.buffer).setUint32(0, index.length, true);
  out.set(index, 4);
  let at = 4 + index.length;
  for (const e of entries) {
    out.set(e.bytes, at);
    at += e.bytes.length;
  }
  return out.buffer;
}

describe("espeak manifest", () => {
  it("lists hashed files and a dictionary per language", () => {
    for (const f of ESPEAK_FILES) expect(f.sha256).toMatch(/^[0-9a-f]{64}$/);
    for (const d of Object.values(ESPEAK_DICT))
      expect(ESPEAK_FILES.some((f) => f.file === `${d}_dict`)).toBe(true);
  });
});

describe("unpack", () => {
  it("reads the index and file bytes", () => {
    const files = unpack(pack({ "a/b": "xyz", c: "12" }));
    expect(files.map((f) => f.path)).toEqual(["a/b", "c"]);
    expect(new TextDecoder().decode(files[0]!.bytes)).toBe("xyz");
  });
});

describe("createEspeakPhonemizer", () => {
  function setup() {
    const written: string[] = [];
    const calls: string[] = [];
    const fetched: string[] = [];
    const rt: EspeakRuntime = {
      HEAP16: Int16Array.from([0, 0, 16384, -16384, 0, 0]),
      FS: { mkdir: () => undefined, writeFile: (p) => void written.push(p) },
      ccall(name, _r, _a, values) {
        calls.push(`${name}:${values[0]}`);
        if (name === "ph_speak") return 2;
        if (name === "ph_pcm") return 4; // byte offset: sample index 2
        if (name === "ph_init") return 22050;
        return name === "ph_text" ? "a b\n\nc\n" : 0;
      },
    };
    const store = {
      fetchModel: async (url: string) => {
        fetched.push(url);
        return {
          data: url.endsWith("base.pack")
            ? pack({ "lang/x": "1", phontab: "2" })
            : new ArrayBuffer(4),
        };
      },
    } as unknown as ModelStore;
    return { rt, written, calls, fetched, store };
  }

  it("writes the data, loads a dictionary once and splits clauses", async () => {
    const s = setup();
    const ph = await createEspeakPhonemizer({
      baseUrl: "https://example.test/e",
      loadFactory: async () => async () => s.rt,
      store: s.store,
    });
    expect(await ph("hi", "de")).toEqual(["a b", "c"]);
    await ph("hi again", "de");
    expect(s.written).toContain("/espeak-ng-data/lang/x");
    expect(s.written.filter((p) => p.endsWith("de_dict"))).toHaveLength(1);
    expect(s.calls.filter((c) => c.startsWith("ph_voice"))).toEqual([
      "ph_voice:de",
    ]);
    expect(
      s.fetched.every((u) => u.startsWith("https://example.test/e/")),
    ).toBe(true);
  });

  it("maps fr-fr to fr and rejects unknown languages", async () => {
    const s = setup();
    const ph = await createEspeakPhonemizer({
      baseUrl: "https://example.test/e",
      loadFactory: async () => async () => s.rt,
      store: s.store,
    });
    await ph("x", "fr-fr");
    expect(s.calls).toContain("ph_voice:fr");
    await expect(ph("x", "xx")).rejects.toThrow(/not available/);
    // the queue survives a failure
    expect(await ph("x", "fr")).toEqual(["a b", "c"]);
  });

  it("reads synthesized samples from the module memory", async () => {
    const s = setup();
    const e = await openEspeak({
      baseUrl: "https://example.test/e",
      loadFactory: async () => async () => s.rt,
      store: s.store,
    });
    const r = await e.synthesize("hi", "en-us", 175, 50);
    expect(r.sampleRate).toBe(22050);
    expect(Array.from(r.pcm)).toEqual([0.5, -0.5]);
  });
});
