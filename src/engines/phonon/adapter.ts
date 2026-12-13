// Phonon 31m adapter. The `phonon-tts` package (MIT or Apache-2.0) runs the model: Rust compiled to
// WebAssembly on the CPU, or WebGPU kernels. It starts its own worker, so this adapter runs inside
// our engine worker and hands it verified bytes: the weights as a blob URL, each voice with
// `addVoice`. No URL given to the package points at a third party and nothing here sends the text
// anywhere.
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
import { selfCheck } from "../../core/selfcheck";
import { IntegrityError, ModelStore } from "../../core/storage";
import { PHONON_FILES, PHONON_VOICES, type ManifestFile } from "./manifest";

/** The part of `phonon-tts` this adapter uses. */
export interface PhononInstance {
  sampleRate: number;
  device: string;
  addVoice(name: string, source: ArrayBuffer): Promise<void>;
  stream(
    text: string,
    options: { voice?: string; temperature?: number; signal?: AbortSignal },
  ): AsyncIterable<Float32Array>;
  dispose(): void;
}
export interface PhononModule {
  load(options: Record<string, unknown>): Promise<PhononInstance>;
}

export interface PhononDeps {
  loadPackage(): Promise<PhononModule>;
  /** Where the weights, tokenizer, config and voices live. */
  baseUrl: string;
  /** Where the package's `.wasm` files live. */
  runtimeBase: string;
  hasWebGPU(): boolean;
  store?: ModelStore;
  createBlobUrl?(bytes: ArrayBuffer): string;
}

const find = (file: string): ManifestFile => {
  const f = PHONON_FILES.find((x) => x.file === file);
  if (!f) throw new Error(`Unknown Phonon file ${file}`);
  return f;
};

const DEFAULT_VOICE = PHONON_VOICES[0]!.id;

export class PhononAdapter implements Adapter {
  readonly limits = { maxChars: 300 };
  private readonly store: ModelStore;
  private tts: PhononInstance | null = null;
  private readonly addedVoices = new Set<string>();
  private readonly blobUrls: string[] = [];
  private disposed = false;

  constructor(private readonly deps: PhononDeps) {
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

  private blobUrl(bytes: ArrayBuffer): string {
    const url = this.deps.createBlobUrl
      ? this.deps.createBlobUrl(bytes)
      : URL.createObjectURL(new Blob([bytes]));
    this.blobUrls.push(url);
    return url;
  }

  async load({ device, onProgress, signal }: LoadOptions): Promise<LoadResult> {
    const caps = await this.capabilities();
    if (!caps[device])
      return {
        ok: false,
        reason: "unsupported",
        detail: `${device} is not available`,
      };
    const needed = ["model.q8.gguf", "tokenizer.json", "config.json"];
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
      const pkg = await this.deps.loadPackage();
      this.tts = await pkg.load({
        lang: "en",
        quant: "q8",
        device: device === "webgpu" ? "webgpu" : "cpu",
        threads: 1, // no cross-origin isolation
        cache: false, // our own store keeps the files
        model: {
          weights: { q8: this.blobUrl(data.get("model.q8.gguf")!) },
          tokenizer: this.blobUrl(data.get("tokenizer.json")!),
          config: this.blobUrl(data.get("config.json")!),
          voices: {},
        },
        wasmUrl: `${this.deps.runtimeBase}/phonon_tts_bg.wasm`,
        simdWasmUrl: `${this.deps.runtimeBase}/phonon_tts_simd_bg.wasm`,
        threadsWasmUrl: `${this.deps.runtimeBase}/phonon_tts_bg.wasm`,
        threadsSimdWasmUrl: `${this.deps.runtimeBase}/phonon_tts_simd_bg.wasm`,
      });

      if (device === "webgpu") {
        const probe = "Hello there, this is a short test.";
        const audio = await this.render(
          probe,
          DEFAULT_VOICE,
          0.3,
          new AbortController().signal,
        );
        const check = selfCheck(audio, this.tts.sampleRate, {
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

  private async ensureVoice(id: string, signal?: AbortSignal) {
    if (this.addedVoices.has(id)) return;
    const v = PHONON_VOICES.find((x) => x.id === id);
    if (!v) throw new Error(`Unknown voice ${id}`);
    await this.tts!.addVoice(id, await this.fetchFile(v.file, signal));
    this.addedVoices.add(id);
  }

  private async render(
    text: string,
    voice: string,
    temperature: number,
    signal: AbortSignal,
  ) {
    await this.ensureVoice(voice, signal);
    const parts: Float32Array[] = [];
    for await (const pcm of this.tts!.stream(text, {
      voice,
      temperature,
      signal,
    }))
      parts.push(pcm);
    const out = new Float32Array(parts.reduce((n, p) => n + p.length, 0));
    let at = 0;
    for (const p of parts) {
      out.set(p, at);
      at += p.length;
    }
    return out;
  }

  async speak(
    req: SpeakRequest,
    onChunk: (c: AudioChunk) => void,
  ): Promise<void> {
    if (this.disposed) throw new Error("Adapter is disposed");
    if (!this.tts) throw new Error("Model is not loaded");
    const t = req.settings["temperature"];
    const temperature =
      typeof t === "number" ? Math.min(1, Math.max(0, t)) : 0.3;
    const chunks = prepareChunks(req.text, (x) => normalize(x, "en"), {
      maxChars: this.limits.maxChars,
      firstMaxChars: FIRST_CHUNK_CHARS,
    });
    for (const c of chunks) {
      if (req.signal.aborted) return;
      const audio = await this.render(
        c.spoken,
        req.voiceId,
        temperature,
        req.signal,
      );
      if (req.signal.aborted) return;
      onChunk({
        index: c.index,
        total: c.total,
        text: c.text,
        start: c.start,
        end: c.end,
        audio,
        sampleRate: this.tts.sampleRate,
      });
    }
  }

  dispose(): void {
    this.disposed = true;
    this.tts?.dispose();
    this.tts = null;
    for (const u of this.blobUrls) URL.revokeObjectURL(u);
    this.blobUrls.length = 0;
    this.addedVoices.clear();
  }
}
