// Pocket TTS adapter (Kyutai, 100M parameters, int8 ONNX). CPU only: it runs on ONNX Runtime Web's
// WASM backend, single-threaded (no cross-origin isolation). The four models (about 125 MB) are
// downloaded once, verified and cached; a voice state (about 6 MB) is fetched on first use.
import type {
  Adapter,
  AudioChunk,
  Capabilities,
  LoadOptions,
  LoadResult,
  SpeakRequest,
} from "../../core/adapter";
import { prepareChunks } from "../../core/chunker";
import { normalize } from "../../core/normalize";
import { selfCheck } from "../../core/selfcheck";
import { ModelStore, IntegrityError } from "../../core/storage";
import { POCKET_FILES, POCKET_GAIN, POCKET_VOICES } from "./manifest";
import {
  generate,
  voiceState,
  type Bundle,
  type OrtLike,
  type SessionLike,
  type Sessions,
  type VoiceState,
} from "./pipeline";
import { readSafetensors } from "./safetensors";
import { SentencePieceUnigram } from "./tokenizer";

export interface OrtRuntime extends OrtLike {
  InferenceSession: {
    create(
      model: Uint8Array,
      options: {
        executionProviders: string[];
        graphOptimizationLevel?: string;
      },
    ): Promise<SessionLike & { release?(): Promise<void> }>;
  };
}

export interface PocketDeps {
  loadRuntime(): Promise<OrtRuntime>;
  /** Where the files live; the file path from the manifest is appended. */
  baseUrl: string;
  store?: ModelStore;
}

const MODEL_FILES = {
  textConditioner: "text_conditioner.onnx",
  main: "flow_lm_main_int8.onnx",
  flow: "flow_lm_flow_int8.onnx",
  decoder: "mimi_decoder_int8.onnx",
} as const;
const CONFIG_FILES = ["bundle.json", "tokenizer.model"];

const find = (file: string) => {
  const f = POCKET_FILES.find((x) => x.file === file);
  if (!f) throw new Error(`Unknown Pocket TTS file ${file}`);
  return f;
};

export class PocketAdapter implements Adapter {
  // About 50 tokens per piece is what the model was trained on; 160 characters is a safe fit.
  readonly limits = { maxChars: 160 };
  private readonly store: ModelStore;
  private ort: OrtRuntime | null = null;
  private sessions: Sessions | null = null;
  private bundle: Bundle | null = null;
  private tokenizer: SentencePieceUnigram | null = null;
  private readonly voices = new Map<string, VoiceState>();
  private disposed = false;

  constructor(private readonly deps: PocketDeps) {
    this.store = deps.store ?? new ModelStore();
  }

  async capabilities(): Promise<Capabilities> {
    return { webgpu: false, wasm: true };
  }

  private async fetchFile(
    file: string,
    signal?: AbortSignal,
    onProgress?: (n: number) => void,
  ) {
    const m = find(file);
    let last = 0;
    const r = await this.store.fetchModel(`${this.deps.baseUrl}/${file}`, {
      bytes: m.bytes,
      sha256: m.sha256,
      ...(signal ? { signal } : {}),
      onProgress: (loaded) => {
        onProgress?.(loaded - last);
        last = loaded;
      },
    });
    return r.data;
  }

  async load({ device, onProgress, signal }: LoadOptions): Promise<LoadResult> {
    if (device !== "wasm")
      return {
        ok: false,
        reason: "unsupported",
        detail: "Pocket TTS runs on the processor only",
      };
    const needed = [...Object.values(MODEL_FILES), ...CONFIG_FILES];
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
      this.bundle = JSON.parse(
        new TextDecoder().decode(data.get("bundle.json")!),
      ) as Bundle;
      this.tokenizer = new SentencePieceUnigram(
        new Uint8Array(data.get("tokenizer.model")!),
      );
      const ort = await this.deps.loadRuntime();
      const make = (f: string) =>
        ort.InferenceSession.create(new Uint8Array(data.get(f)!), {
          executionProviders: ["wasm"],
          graphOptimizationLevel: "all",
        });
      this.sessions = {
        textConditioner: await make(MODEL_FILES.textConditioner),
        main: await make(MODEL_FILES.main),
        flow: await make(MODEL_FILES.flow),
        decoder: await make(MODEL_FILES.decoder),
      };
      this.ort = ort;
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

  private async voice(id: string, signal?: AbortSignal): Promise<VoiceState> {
    const hit = this.voices.get(id);
    if (hit) return hit;
    if (!POCKET_VOICES.some((v) => v.id === id))
      throw new Error(`Unknown Pocket TTS voice ${id}`);
    const buf = await this.fetchFile(`voices/${id}.safetensors`, signal);
    const v = voiceState(
      this.bundle!.flow_lm_state_manifest,
      readSafetensors(buf),
    );
    this.voices.set(id, v);
    return v;
  }

  private async run(
    text: string,
    voiceId: string,
    temperature: number,
    signal?: AbortSignal,
  ) {
    const tok = this.tokenizer!;
    const raw = await generate(
      this.ort!,
      this.sessions!,
      this.bundle!,
      await this.voice(voiceId, signal),
      (t) => tok.encode(t),
      text,
      { temperature, ...(signal ? { signal } : {}) },
    );
    let peak = 0;
    for (const x of raw) peak = Math.max(peak, Math.abs(x));
    // Fixed per-voice gain, reduced if this text would push the peak past 0.98.
    const gain = Math.min(
      POCKET_GAIN[voiceId] ?? 1,
      peak > 0 ? 0.98 / peak : 1,
    );
    const audio = gain === 1 ? raw : raw.map((x) => x * gain);
    return { audio, sampleRate: this.bundle!.sample_rate };
  }

  async speak(
    req: SpeakRequest,
    onChunk: (c: AudioChunk) => void,
  ): Promise<void> {
    if (this.disposed) throw new Error("Adapter is disposed");
    if (!this.sessions) throw new Error("Model is not loaded");
    const t = req.settings["temperature"];
    const temperature =
      typeof t === "number" ? Math.min(1.2, Math.max(0.05, t)) : 0.3;
    const chunks = prepareChunks(req.text, (x) => normalize(x, "en"), {
      maxChars: this.limits.maxChars,
    });
    for (const c of chunks) {
      if (req.signal.aborted) return;
      const r = await this.run(c.spoken, req.voiceId, temperature, req.signal);
      if (req.signal.aborted) return;
      onChunk({
        index: c.index,
        total: c.total,
        text: c.text,
        start: c.start,
        end: c.end,
        audio: r.audio,
        sampleRate: r.sampleRate,
      });
    }
  }

  /** Used by the self-check in tests and the sample renderer. */
  async probe(): Promise<boolean> {
    const text = "Hello there, this is a short test.";
    const r = await this.run(text, "alba", 0.3);
    return selfCheck(r.audio, r.sampleRate, { chars: text.length }).ok;
  }

  dispose(): void {
    this.disposed = true;
    this.sessions = null;
    this.voices.clear();
  }
}
