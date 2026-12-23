// Pocket TTS adapter (Kyutai, 100M parameters, int8 ONNX). CPU only: it runs on ONNX Runtime Web's
// WASM backend, single-threaded (no cross-origin isolation). The four models (about 101 MB) are
// downloaded once, verified and cached; a voice state (about 6 MB) is fetched on first use.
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
import { ModelStore, IntegrityError } from "../../core/storage";
import {
  POCKET_LANGUAGE_FILES,
  POCKET_LANGUAGE_STATS,
  POCKET_LANGUAGE_VOICES,
  type PocketLanguage,
} from "./languages";
import { POCKET_FILES, POCKET_GAIN, POCKET_VOICES } from "./manifest";
import {
  generate,
  readNpyFloat32,
  voiceFromEmbedding,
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
  textConditioner: "text_conditioner.int8.onnx",
  main: "flow_lm_main_int8.onnx",
  flow: "flow_lm_flow_int8.onnx",
  decoder: "mimi_decoder.int8.onnx",
} as const;
/** The larger files this site used before; a visitor who still has them gets the space back. */
const REPLACED_FILES = ["text_conditioner.onnx", "mimi_decoder_int8.onnx"];
const CONFIG_FILES = ["bundle.json", "tokenizer.model"];

const ALL_FILES = [...POCKET_FILES, ...POCKET_LANGUAGE_FILES];
const find = (file: string) => {
  const f = ALL_FILES.find((x) => x.file === file);
  if (!f) throw new Error(`Unknown Pocket TTS file ${file}`);
  return f;
};

type Language = "en" | PocketLanguage;
/** `alba` is English; `alba-de` is the same voice speaking German (also -it, -pt, -es). */
function parseVoiceId(id: string): { name: string; language: Language } {
  const m = /^(.+)-(de|it|pt|es)$/.exec(id);
  return m
    ? { name: m[1]!, language: m[2] as PocketLanguage }
    : { name: id, language: "en" };
}
const prefix = (l: Language) => (l === "en" ? "" : `${l}/`);

export class PocketAdapter implements Adapter {
  // About 50 tokens per piece is what the model was trained on; 160 characters is a safe fit.
  readonly limits = { maxChars: 160 };
  private readonly store: ModelStore;
  private ort: OrtRuntime | null = null;
  private sessions: Sessions | null = null;
  private bundle: Bundle | null = null;
  private tokenizer: SentencePieceUnigram | null = null;
  private readonly voices = new Map<string, VoiceState>();
  private language: Language | null = null;
  private bos: Float32Array | null = null;
  private loading: Promise<void> | null = null;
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
        detail: "Pocket TTS runs on the processor only",
      };
    try {
      this.ort = await this.deps.loadRuntime();
      await this.useLanguage(
        voiceId ? parseVoiceId(voiceId).language : "en",
        signal,
        onProgress,
      );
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

  /**
   * Make one language's four models current (about 101 MB, downloaded once and cached). Another
   * language is released first, so only one set is in memory.
   */
  private async useLanguage(
    language: Language,
    signal?: AbortSignal,
    onProgress?: (loaded: number, total: number) => void,
  ): Promise<void> {
    if (this.language === language && this.sessions) return;
    if (this.loading) await this.loading;
    if (this.language === language && this.sessions) return;
    this.loading = this.loadLanguage(language, signal, onProgress);
    try {
      await this.loading;
    } finally {
      this.loading = null;
    }
  }

  private async loadLanguage(
    language: Language,
    signal?: AbortSignal,
    onProgress?: (loaded: number, total: number) => void,
  ): Promise<void> {
    const p = prefix(language);
    const needed = [
      ...Object.values(MODEL_FILES),
      ...CONFIG_FILES,
      ...(language === "en" ? [] : ["bos_before_voice.npy"]),
    ].map((f) => p + f);
    const total = needed.reduce((n, f) => n + find(f).bytes, 0);
    let loaded = 0;
    const bump = (n: number) => {
      loaded += n;
      onProgress?.(Math.min(loaded, total), total);
    };
    const data = new Map<string, ArrayBuffer>();
    for (const f of needed) {
      if (signal?.aborted) throw new Error("cancelled");
      data.set(f, await this.fetchFile(f, signal, bump));
    }
    const ort = this.ort!;
    const old = this.sessions;
    this.sessions = null;
    this.voices.clear();
    if (old)
      for (const x of Object.values(old))
        await (x as { release?(): Promise<void> }).release?.();
    this.bundle = JSON.parse(
      new TextDecoder().decode(data.get(`${p}bundle.json`)!),
    ) as Bundle;
    this.bos =
      language === "en"
        ? null
        : readNpyFloat32(data.get(`${p}bos_before_voice.npy`)!);
    this.tokenizer = new SentencePieceUnigram(
      new Uint8Array(data.get(`${p}tokenizer.model`)!),
    );
    const make = (f: string) =>
      ort.InferenceSession.create(new Uint8Array(data.get(p + f)!), {
        executionProviders: ["wasm"],
        graphOptimizationLevel: "all",
      });
    this.sessions = {
      textConditioner: await make(MODEL_FILES.textConditioner),
      main: await make(MODEL_FILES.main),
      flow: await make(MODEL_FILES.flow),
      decoder: await make(MODEL_FILES.decoder),
    };
    this.language = language;
    for (const f of REPLACED_FILES)
      void this.store
        .remove(`${this.deps.baseUrl}/${p}${f}`)
        .catch(() => false);
  }

  private async voice(id: string, signal?: AbortSignal): Promise<VoiceState> {
    const hit = this.voices.get(id);
    if (hit) return hit;
    const { name, language } = parseVoiceId(id);
    let v: VoiceState;
    if (language === "en") {
      if (!POCKET_VOICES.some((x) => x.id === name))
        throw new Error(`Unknown Pocket TTS voice ${id}`);
      const buf = await this.fetchFile(`voices/${name}.safetensors`, signal);
      v = voiceState(this.bundle!.flow_lm_state_manifest, readSafetensors(buf));
    } else {
      if (!POCKET_LANGUAGE_VOICES[language].includes(name))
        throw new Error(`Pocket TTS has no ${name} voice in ${language}`);
      v = await voiceFromEmbedding(
        this.ort!,
        this.sessions!,
        this.bundle!,
        this.bos!,
        new Float32Array(0), // the default voice has no audio prompt
      );
    }
    this.voices.set(id, v);
    return v;
  }

  private async run(
    text: string,
    voiceId: string,
    temperature: number,
    signal?: AbortSignal,
  ) {
    await this.useLanguage(parseVoiceId(voiceId).language, signal);
    const tok = this.tokenizer!;
    const raw = await generate(
      this.ort!,
      this.sessions!,
      this.bundle!,
      await this.voice(voiceId, signal),
      (t) => tok.encode(t),
      text,
      {
        temperature,
        ...(this.language && this.language !== "en"
          ? { stats: POCKET_LANGUAGE_STATS[this.language] }
          : {}),
        ...(signal ? { signal } : {}),
      },
    );
    let peak = 0;
    for (const x of raw) peak = Math.max(peak, Math.abs(x));
    // Fixed per-voice gain, reduced if this text would push the peak past 0.98.
    const gain = Math.min(
      POCKET_GAIN[voiceId] ?? POCKET_GAIN[parseVoiceId(voiceId).name] ?? 1,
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
    if (!this.ort) throw new Error("Model is not loaded");
    const t = req.settings["temperature"];
    const temperature =
      typeof t === "number" ? Math.min(1.2, Math.max(0.05, t)) : 0.3;
    const language = parseVoiceId(req.voiceId).language;
    await this.useLanguage(language, req.signal);
    if (req.signal.aborted) return;
    const chunks = prepareChunks(req.text, (x) => normalize(x, language), {
      maxChars: this.limits.maxChars,
      firstMaxChars: FIRST_CHUNK_CHARS,
    });
    for (const c of chunks) {
      if (req.signal.aborted) return;
      const spoken = this.bundle?.remove_semicolons
        ? c.spoken.replace(/;/g, ",")
        : c.spoken;
      const r = await this.run(spoken, req.voiceId, temperature, req.signal);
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
