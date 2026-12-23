// Kokoro adapter: eSpeak NG phonemes, then the ONNX model on WebGPU (our copy with 8-bit weights,
// expanded to fp32 while it loads) or WASM (int8).
// Voices are fetched one at a time (0.5 MB each). Nothing here sends the text anywhere.
import type {
  Adapter,
  AudioChunk,
  Capabilities,
  LoadOptions,
  LoadResult,
  SpeakRequest,
} from "../../core/adapter";
import { prepareChunks, FIRST_CHUNK_CHARS } from "../../core/chunker";
import { normalize } from "../../core/normalize";
import { joinParts, partsOf } from "../../core/parts";
import { selfCheck } from "../../core/selfcheck";
import { IntegrityError, ModelStore } from "../../core/storage";
import { KOKORO_FILES, type ManifestFile } from "./manifest";
import {
  KOKORO_SAMPLE_RATE,
  runKokoro,
  type OrtLike,
  type SessionLike,
} from "./pipeline";
import {
  phonemizeFor,
  tokenize,
  voiceLanguage,
  type Phonemizer,
  type Vocab,
} from "./text";

export interface OrtRuntime extends OrtLike {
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

export interface KokoroDeps {
  loadRuntime(device: "webgpu" | "wasm"): Promise<OrtRuntime>;
  loadPhonemizer(): Promise<Phonemizer>;
  baseUrl: string;
  hasWebGPU(): boolean;
  store?: ModelStore;
}

const MODEL_FILE = {
  webgpu: "onnx/model.int8.onnx",
  wasm: "onnx/model_quantized.onnx",
} as const;
/** The full-size graphics-card model this site used before; its 326 MB go back to the visitor. */
const REPLACED_FILE = "onnx/model.onnx";

const find = (file: string): ManifestFile => {
  const f = KOKORO_FILES.find((x) => x.file === file);
  if (!f) throw new Error(`Unknown Kokoro file ${file}`);
  return f;
};

export class KokoroAdapter implements Adapter {
  readonly limits = { maxChars: 300 };
  private readonly store: ModelStore;
  private ort: OrtRuntime | null = null;
  private session: SessionLike | null = null;
  private vocab: Vocab | null = null;
  private phonemize: Phonemizer | null = null;
  private readonly voices = new Map<string, Float32Array>();
  private disposed = false;

  constructor(private readonly deps: KokoroDeps) {
    this.store = deps.store ?? new ModelStore();
  }

  async capabilities(): Promise<Capabilities> {
    return { webgpu: this.deps.hasWebGPU(), wasm: true };
  }

  private async fetchFile(
    file: string,
    signal?: AbortSignal,
    onBytes?: (n: number) => void,
  ) {
    const m = find(file);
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

  async load({ device, onProgress, signal }: LoadOptions): Promise<LoadResult> {
    const caps = await this.capabilities();
    if (!caps[device])
      return {
        ok: false,
        reason: "unsupported",
        detail: `${device} is not available`,
      };
    const modelParts = partsOf(KOKORO_FILES, MODEL_FILE[device]);
    const needed = [...modelParts, "tokenizer.json"];
    const total = needed.reduce((n, f) => n + find(f).bytes, 0);
    let loaded = 0;
    const bump = (n: number) => {
      loaded += n;
      onProgress(Math.min(loaded, total), total);
    };
    try {
      const data = new Map<string, ArrayBuffer>();
      for (const f of needed) {
        if (signal?.aborted) return { ok: false, reason: "cancelled" };
        data.set(f, await this.fetchFile(f, signal, bump));
      }
      const tok = JSON.parse(
        new TextDecoder().decode(data.get("tokenizer.json")!),
      ) as {
        model: { vocab: Vocab };
      };
      this.vocab = tok.model.vocab;
      this.phonemize = await this.deps.loadPhonemizer();
      const ort = await this.deps.loadRuntime(device);
      this.session = await ort.InferenceSession.create(
        joinParts(modelParts.map((f) => data.get(f)!)),
        {
          executionProviders: [device],
          graphOptimizationLevel: "all",
        },
      );
      this.ort = ort;
      data.clear(); // the session keeps its own copy
      if (device === "webgpu")
        void this.store
          .remove(`${this.deps.baseUrl}/${REPLACED_FILE}`)
          .catch(() => false);

      if (device === "webgpu") {
        const probe = "Hello there, this is a short test.";
        const audio = await this.synth(probe, "af_heart", 1);
        const check = selfCheck(audio!, KOKORO_SAMPLE_RATE, {
          chars: probe.length,
        });
        if (!check.ok)
          return {
            ok: false,
            reason: "gpu-selfcheck-failed",
            detail: check.reasons.join(", "),
          };
      }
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

  private async voice(id: string, signal?: AbortSignal): Promise<Float32Array> {
    const hit = this.voices.get(id);
    if (hit) return hit;
    const buf = await this.fetchFile(`voices/${id}.bin`, signal);
    const v = new Float32Array(buf);
    this.voices.set(id, v);
    return v;
  }

  /** Audio for one piece of text, or null when the voice's language has no front end yet. */
  private async synth(
    text: string,
    voiceId: string,
    speed: number,
    signal?: AbortSignal,
  ) {
    const ph = await phonemizeFor(text, voiceId, this.phonemize!);
    if (ph === null) return null;
    const ids = tokenize(ph, this.vocab!);
    if (ids.length <= 2) return new Float32Array(0);
    return runKokoro(
      this.ort!,
      this.session!,
      ids,
      await this.voice(voiceId, signal),
      speed,
    );
  }

  async speak(
    req: SpeakRequest,
    onChunk: (c: AudioChunk) => void,
  ): Promise<void> {
    if (this.disposed) throw new Error("Adapter is disposed");
    if (!this.session) throw new Error("Model is not loaded");
    if (!voiceLanguage(req.voiceId))
      throw new Error(
        "This voice's language needs a text front end that is not available yet",
      );
    const speed =
      typeof req.settings["speed"] === "number" ? req.settings["speed"] : 1;
    const lang = voiceLanguage(req.voiceId)!.split("-")[0]!;
    const chunks = prepareChunks(req.text, (t) => normalize(t, lang), {
      maxChars: this.limits.maxChars,
      firstMaxChars: FIRST_CHUNK_CHARS,
    });
    for (const c of chunks) {
      if (req.signal.aborted) return;
      const audio = await this.synth(c.spoken, req.voiceId, speed, req.signal);
      if (req.signal.aborted) return;
      onChunk({
        index: c.index,
        total: c.total,
        text: c.text,
        start: c.start,
        end: c.end,
        audio: audio ?? new Float32Array(0),
        sampleRate: KOKORO_SAMPLE_RATE,
      });
    }
  }

  dispose(): void {
    this.disposed = true;
    this.session = null;
    this.voices.clear();
  }
}
