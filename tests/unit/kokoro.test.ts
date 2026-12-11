import { describe, expect, it } from "vitest";
import {
  fixPhonemes,
  phonemizeFor,
  splitPunctuation,
  tidy,
  tokenize,
  voiceLanguage,
  KOKORO_MAX_TOKENS,
} from "../../src/engines/kokoro/text";
import {
  pickStyle,
  runKokoro,
  type OrtLike,
  type TensorLike,
} from "../../src/engines/kokoro/pipeline";
import {
  KokoroAdapter,
  type OrtRuntime,
} from "../../src/engines/kokoro/adapter";
import { KOKORO_FILES } from "../../src/engines/kokoro/manifest";

class T implements TensorLike {
  constructor(
    readonly type: string,
    readonly data: Float32Array | BigInt64Array,
    readonly dims: number[],
  ) {}
}
const ort: OrtLike = { Tensor: T as never };

describe("text", () => {
  it("maps voices to languages", () => {
    expect(voiceLanguage("af_heart")).toBe("en-us");
    expect(voiceLanguage("bf_emma")).toBe("en-gb");
    expect(voiceLanguage("ef_dora")).toBe("es");
    expect(voiceLanguage("pf_dora")).toBe("pt-br");
    expect(voiceLanguage("jf_alpha")).toBeNull();
    expect(voiceLanguage("zf_xiaobei")).toBeNull();
  });
  it("tidies quotes, brackets and titles", () => {
    expect(tidy("Dr. Smith said (hello)’s")).toBe(
      "Doctor Smith said «hello»'s",
    );
    expect(tidy("a    b")).toBe("a b");
  });
  it("splits punctuation runs from text", () => {
    expect(splitPunctuation("Hi, you!")).toEqual([
      { match: false, text: "Hi" },
      { match: true, text: ", " },
      { match: false, text: "you" },
      { match: true, text: "!" },
    ]);
  });
  it("fixes eSpeak output", () => {
    expect(fixPhonemes("rɪd", true)).toBe("ɹɪd");
    expect(fixPhonemes("nˈaɪnti", false)).toBe("nˈaɪndi");
    expect(fixPhonemes("nˈaɪnti", true)).toBe("nˈaɪnti");
  });
  it("phonemizes per segment and keeps punctuation", async () => {
    const calls: string[] = [];
    const ph = await phonemizeFor("Hi, you!", "af_heart", async (t, l) => {
      calls.push(`${t}|${l}`);
      return [t.toUpperCase()];
    });
    expect(calls).toEqual(["Hi|en-us", "you|en-us"]);
    expect(ph).toBe("HI, YOU!");
    expect(await phonemizeFor("x", "jf_alpha", async () => [])).toBeNull();
  });
  it("tokenizes with pad ids and drops unknown characters", () => {
    const vocab = { a: 5, b: 6 };
    expect(tokenize("abz", vocab)).toEqual([0, 5, 6, 0]);
    expect(tokenize("a".repeat(600), vocab)).toHaveLength(
      KOKORO_MAX_TOKENS + 2,
    );
  });
});

describe("pipeline", () => {
  it("picks the style row by token count", () => {
    const voice = Float32Array.from({ length: 256 * 510 }, (_, i) =>
      Math.floor(i / 256),
    );
    expect(pickStyle(voice, 12)[0]).toBe(10);
    expect(pickStyle(voice, 1)[0]).toBe(0);
    expect(pickStyle(voice, 9999)[0]).toBe(509);
  });
  it("feeds ids, style and speed and returns the waveform", async () => {
    let feeds: Record<string, TensorLike> = {};
    const session = {
      async run(f: Record<string, TensorLike>) {
        feeds = f;
        return {
          waveform: new T("float32", Float32Array.of(0.1, 0.2), [1, 2]),
        };
      },
    };
    const out = await runKokoro(
      ort,
      session,
      [0, 5, 0],
      new Float32Array(256 * 510),
      1.2,
    );
    expect(Array.from(out)).toEqual([expect.closeTo(0.1), expect.closeTo(0.2)]);
    expect(feeds["input_ids"]!.dims).toEqual([1, 3]);
    expect(feeds["style"]!.dims).toEqual([1, 256]);
    expect(Number(feeds["speed"]!.data[0])).toBeCloseTo(1.2);
  });
});

describe("adapter", () => {
  it("reports webgpu unsupported when absent and manifest is sane", async () => {
    const a = new KokoroAdapter({
      baseUrl: "x",
      hasWebGPU: () => false,
      loadRuntime: async () => ({}) as OrtRuntime,
      loadPhonemizer: async () => async () => [],
    });
    expect(await a.load({ device: "webgpu", onProgress() {} })).toMatchObject({
      ok: false,
      reason: "unsupported",
    });
    expect(
      KOKORO_FILES.filter((f) => f.file.startsWith("voices/")),
    ).toHaveLength(54);
    for (const f of KOKORO_FILES) expect(f.sha256).toMatch(/^[0-9a-f]{64}$/);
  });
});
