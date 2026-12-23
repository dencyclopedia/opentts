// KittenTTS 2 adapter. Nano: one small int8 model per language (17 MB). Mini: one 83 MB int8 model for
// every language plus a voice pack per language. Run with ONNX Runtime on WASM. The language of the
// chosen voice loads with the engine; others download the first time a voice of that language speaks. Nothing here sends the text anywhere.
import type {
  Adapter,
  AudioChunk,
  Capabilities,
  LoadOptions,
  LoadResult,
  SpeakRequest,
} from "../../core/adapter";
import {
  prepareChunks,
  FIRST_CHUNK_CHARS,
  FIRST_CHUNK_CHARS_SLOW,
} from "../../core/chunker";
import { normalize } from "../../core/normalize";
import { IntegrityError, ModelStore } from "../../core/storage";
import type { Phonemizer, Vocab } from "../kokoro/text";
import {
  KITTEN_FILES,
  KITTEN_LANGS,
  KITTEN_MINI_FILES,
  KITTEN_MINI_LANGS,
  type KittenLang,
  type KittenVariant,
  type ManifestFile,
} from "./manifest";
import { parseNpz, type NpyArray } from "./npz";
import { phonemizeKitten, shape, tokenizeKitten, trimFor } from "./text";

interface TensorLike {
  readonly data: ArrayLike<number | bigint>;
  readonly dims: readonly number[];
}
interface SessionLike {
  run(feeds: Record<string, TensorLike>): Promise<Record<string, TensorLike>>;
}
export interface OrtRuntime {
  Tensor: new (
    type: "float32" | "int64",
    data: Float32Array | BigInt64Array,
    dims: number[],
  ) => TensorLike;
  InferenceSession: {
    create(
      model: Uint8Array,
      options: {
        executionProviders: string[];
        graphOptimizationLevel?: string;
      },
    ): Promise<SessionLike>;
  };
}

export interface KittenDeps {
  loadRuntime(): Promise<OrtRuntime>;
  loadPhonemizer(): Promise<Phonemizer>;
  baseUrl: string;
  store?: ModelStore;
  /** "nano": one model per language. "mini": one model for all languages. Default "nano". */
  variant?: KittenVariant;
}

const KITTEN_SAMPLE_RATE = 24000;
/** Runs per chunk before invalid samples are accepted as silence. */
const MAX_ATTEMPTS = 3;

const MINI_MODEL = "kitten_tts_2_mini.onnx";

const findIn = (files: ManifestFile[], file: string): ManifestFile => {
  const f = files.find((x) => x.file === file);
  if (!f) throw new Error(`Unknown Kitten file ${file}`);
  return f;
};

/** Voice ids look like "de-anna": language, then the voice key. */
export function parseVoice(
  id: string,
  variant: KittenVariant = "nano",
): { lang: KittenLang; key: string } | null {
  const [lang, ...rest] = id.split("-");
  const langs: readonly string[] =
    variant === "mini" ? KITTEN_MINI_LANGS : KITTEN_LANGS;
  if (!langs.includes(lang ?? "") || !rest.length) return null;
  return { lang: lang as KittenLang, key: rest.join("-") };
}

export class KittenAdapter implements Adapter {
  readonly limits = { maxChars: 250 };
  private readonly store: ModelStore;
  private ort: OrtRuntime | null = null;
  private vocab: Vocab | null = null;
  private phonemize: Phonemizer | null = null;
  private readonly sessions = new Map<KittenLang, SessionLike>();
  private miniSession: SessionLike | null = null;
  private readonly variant: KittenVariant;
  private readonly files: ManifestFile[];
  private readonly packs = new Map<KittenLang, Record<string, NpyArray>>();
  private disposed = false;

  constructor(private readonly deps: KittenDeps) {
    this.store = deps.store ?? new ModelStore();
    this.variant = deps.variant ?? "nano";
    this.files = this.variant === "mini" ? KITTEN_MINI_FILES : KITTEN_FILES;
  }

  private find(file: string): ManifestFile {
    return findIn(this.files, file);
  }

  private get mini(): boolean {
    return this.variant === "mini";
  }

  async capabilities(): Promise<Capabilities> {
    return { webgpu: false, wasm: true };
  }

  private async fetchFile(
    file: string,
    signal?: AbortSignal,
    onBytes?: (n: number) => void,
  ) {
    const m = this.find(file);
    let last = 0;
    const r = await this.store.fetchModel(`${this.deps.baseUrl}/${file}`, {
      bytes: m.bytes,
      sha256: m.sha256,
      ...(signal ? { signal } : {}),
      onProgress: (loaded) => {
        onBytes?.(loaded - last);
        last = loaded;
      },
    });
    return r.data;
  }

  private async ensureLanguage(
    lang: KittenLang,
    signal?: AbortSignal,
    onBytes?: (n: number) => void,
  ) {
    if (this.packs.has(lang)) return;
    if (this.mini) {
      if (!this.miniSession) {
        const model = await this.fetchFile(MINI_MODEL, signal, onBytes);
        this.miniSession = await this.ort!.InferenceSession.create(
          new Uint8Array(model),
          { executionProviders: ["wasm"], graphOptimizationLevel: "all" },
        );
      }
      this.packs.set(
        lang,
        parseNpz(await this.fetchFile(`voices_${lang}.npz`, signal, onBytes)),
      );
      return;
    }
    const model = await this.fetchFile(
      `kitten_tts_2_nano_${lang}.onnx`,
      signal,
      onBytes,
    );
    const pack = await this.fetchFile(`voices_${lang}.npz`, signal, onBytes);
    this.sessions.set(
      lang,
      await this.ort!.InferenceSession.create(new Uint8Array(model), {
        executionProviders: ["wasm"],
        graphOptimizationLevel: "all",
      }),
    );
    this.packs.set(lang, parseNpz(pack));
  }

  async load({
    device,
    voiceId,
    onProgress,
    signal,
  }: LoadOptions): Promise<LoadResult> {
    if (device !== "wasm")
      return {
        ok: false,
        reason: "unsupported",
        detail: `${device} is not available`,
      };
    const lang = parseVoice(voiceId ?? "", this.variant)?.lang ?? "en";
    const needed = [
      "vocab.json",
      this.mini ? MINI_MODEL : `kitten_tts_2_nano_${lang}.onnx`,
      `voices_${lang}.npz`,
    ];
    const total = needed.reduce((n, f) => n + this.find(f).bytes, 0);
    let loaded = 0;
    const bump = (n: number) => {
      loaded += n;
      onProgress(Math.min(loaded, total), total);
    };
    try {
      this.vocab = JSON.parse(
        new TextDecoder().decode(
          await this.fetchFile("vocab.json", signal, bump),
        ),
      ) as Vocab;
      this.phonemize = await this.deps.loadPhonemizer();
      this.ort = await this.deps.loadRuntime();
      await this.ensureLanguage(lang, signal, bump);
      return { ok: true, device };
    } catch (e) {
      if (signal?.aborted) return { ok: false, reason: "cancelled" };
      const detail = e instanceof Error ? e.message : String(e);
      if (e instanceof IntegrityError || /download|HTTP|fetch/i.test(detail))
        return { ok: false, reason: "download-failed", detail };
      if (/memory|allocation|alloc/i.test(detail))
        return { ok: false, reason: "out-of-memory", detail };
      throw e;
    }
  }

  private async synth(
    lang: KittenLang,
    key: string,
    phonemes: string,
    speed: number,
    first: boolean,
  ) {
    const ids = tokenizeKitten(phonemes, this.vocab!);
    if (ids.length <= 3) return new Float32Array(0);
    const pack = this.packs.get(lang)?.[key];
    if (!pack) throw new Error(`Unknown voice ${lang}-${key}`);
    const row = Math.min(ids.length - 1, pack.shape[0]! - 1) * 256;
    const o = this.ort!;
    const session = this.mini ? this.miniSession! : this.sessions.get(lang)!;
    // The model draws noise on every run and about one run in a few hundred contains invalid
    // samples (heard as silence for the rest of the sentence). A new run is a new draw.
    for (let attempt = 1; ; attempt++) {
      const out = await session.run({
        input_ids: new o.Tensor(
          "int64",
          BigInt64Array.from(ids, (x) => BigInt(x)),
          [1, ids.length],
        ),
        style: new o.Tensor(
          "float32",
          pack.data.slice(row, row + 256),
          [1, 256],
        ),
        speed: new o.Tensor("float32", Float32Array.of(speed), [1]),
      });
      const wav = out["waveform"]!.data as Float32Array;
      const valid = wav.every(Number.isFinite);
      if (valid || attempt === MAX_ATTEMPTS)
        return shape(
          valid ? wav : wav.map((x) => (Number.isFinite(x) ? x : 0)),
          trimFor(wav.length, out["durations"]!.data, first),
        );
    }
  }

  async speak(
    req: SpeakRequest,
    onChunk: (c: AudioChunk) => void,
  ): Promise<void> {
    if (this.disposed) throw new Error("Adapter is disposed");
    if (!this.vocab) throw new Error("Model is not loaded");
    const v = parseVoice(req.voiceId, this.variant);
    if (!v) throw new Error(`Unknown voice ${req.voiceId}`);
    await this.ensureLanguage(v.lang, req.signal);
    if (req.signal.aborted) return;
    const speed =
      typeof req.settings["speed"] === "number" ? req.settings["speed"] : 1;
    const chunks = prepareChunks(req.text, (t) => normalize(t, v.lang), {
      maxChars: this.limits.maxChars,
      firstMaxChars:
        this.variant === "mini" ? FIRST_CHUNK_CHARS_SLOW : FIRST_CHUNK_CHARS,
    });
    for (const c of chunks) {
      if (req.signal.aborted) return;
      const ph = await phonemizeKitten(
        c.spoken,
        v.lang,
        this.phonemize!,
        this.variant,
      );
      const audio = await this.synth(v.lang, v.key, ph, speed, c.index === 0);
      if (req.signal.aborted) return;
      onChunk({
        index: c.index,
        total: c.total,
        text: c.text,
        start: c.start,
        end: c.end,
        audio,
        sampleRate: KITTEN_SAMPLE_RATE,
      });
    }
  }

  dispose(): void {
    this.disposed = true;
    this.sessions.clear();
    this.miniSession = null;
    this.packs.clear();
  }
}
