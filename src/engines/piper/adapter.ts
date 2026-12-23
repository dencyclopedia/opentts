// Piper voices on ONNX Runtime Web (WASM). Text goes through our eSpeak NG build for phonemes, the
// phonemes become ids with the voice's own map, and the VITS model returns audio. One voice model
// (17 MB for a medium voice) is fetched when it is first used and kept in the Cache Storage.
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
import { IntegrityError, ModelStore } from "../../core/storage";
import type { Espeak, EspeakDeps } from "../espeak/phonemizer";
import { openEspeak } from "../espeak/phonemizer";
import type { OrtLike, SessionLike } from "../kokoro/pipeline";
import { PIPER_VOICES, type PiperFile, type PiperVoice } from "./manifest";

export interface OrtRuntime extends OrtLike {
  InferenceSession: {
    create(
      model: Uint8Array,
      options: {
        executionProviders: string[];
        graphOptimizationLevel?: string;
      },
    ): Promise<SessionLike & { inputNames: readonly string[] }>;
  };
}

export interface PiperDeps {
  loadRuntime(): Promise<OrtRuntime>;
  espeak: EspeakDeps;
  baseUrl: string;
  store?: ModelStore;
}

/** The parts of a voice's `.onnx.json` we use. */
export interface PiperConfig {
  audio: { sample_rate: number };
  espeak: { voice: string };
  inference: { noise_scale: number; length_scale: number; noise_w: number };
  num_speakers: number;
  phoneme_id_map: Record<string, number[]>;
}

const SENTENCE_GAP_SEC = 0.15;

/** Phoneme text to model ids: BOS, then each phoneme followed by a pad, then EOS. */
export function phonemesToIds(
  phonemes: string,
  map: Record<string, number[]>,
): number[] {
  const ids = [...(map["^"] ?? [])];
  for (const ch of phonemes.normalize("NFD")) {
    const id = map[ch];
    if (!id) continue; // symbols the voice was not trained on are dropped, as Piper does
    ids.push(...id, ...(map["_"] ?? []));
  }
  ids.push(...(map["$"] ?? []));
  return ids;
}

const find = (v: PiperVoice, f: PiperFile) => ({ v, f });

export class PiperAdapter implements Adapter {
  readonly limits = { maxChars: 300 };
  private readonly store: ModelStore;
  private ort: OrtRuntime | null = null;
  private espeak: Espeak | null = null;
  private current: {
    id: string;
    session: SessionLike & { inputNames: readonly string[] };
    config: PiperConfig;
  } | null = null;
  private disposed = false;

  constructor(private readonly deps: PiperDeps) {
    this.store = deps.store ?? new ModelStore();
  }

  async capabilities(): Promise<Capabilities> {
    return { webgpu: false, wasm: true };
  }

  private async fetchFile(f: PiperFile, signal?: AbortSignal) {
    return (
      await this.store.fetchModel(`${this.deps.baseUrl}/${f.file}`, {
        bytes: f.bytes,
        sha256: f.sha256,
        ...(signal ? { signal } : {}),
      })
    ).data;
  }

  async load({ device, onProgress, signal }: LoadOptions): Promise<LoadResult> {
    if (device !== "wasm")
      return { ok: false, reason: "unsupported", detail: "CPU only" };
    try {
      this.espeak = await openEspeak(this.deps.espeak, signal);
      this.ort = await this.deps.loadRuntime();
      onProgress(1, 1);
      return { ok: true, device: "wasm" };
    } catch (e) {
      if (signal?.aborted) return { ok: false, reason: "cancelled" };
      const detail = e instanceof Error ? e.message : String(e);
      if (e instanceof IntegrityError || /download|HTTP|fetch/i.test(detail))
        return { ok: false, reason: "download-failed", detail };
      throw e;
    }
  }

  private async useVoice(id: string, signal?: AbortSignal) {
    if (this.current?.id === id) return this.current;
    const voice = PIPER_VOICES.find((v) => v.id === id);
    if (!voice) throw new Error(`Unknown Piper voice ${id}`);
    const { f: model } = find(voice, voice.model);
    const [onnx, cfg] = await Promise.all([
      this.fetchFile(model, signal),
      this.fetchFile(voice.config, signal),
    ]);
    const config = JSON.parse(new TextDecoder().decode(cfg)) as PiperConfig;
    this.current = null; // free the previous voice before building the next session
    const session = await this.ort!.InferenceSession.create(
      new Uint8Array(onnx),
      { executionProviders: ["wasm"], graphOptimizationLevel: "all" },
    );
    this.current = { id, session, config };
    // The full-size file this site used before; a visitor who still has it gets the 63 MB back.
    void this.store
      .remove(`${this.deps.baseUrl}/${id}.onnx`)
      .catch(() => false);
    return this.current;
  }

  private async run(
    c: NonNullable<PiperAdapter["current"]>,
    ids: number[],
    lengthScale: number,
  ): Promise<Float32Array> {
    const ort = this.ort!;
    const feeds: Record<string, ReturnType<typeof tensor>> = {};
    function tensor(
      type: "float32" | "int64",
      data: Float32Array | BigInt64Array,
      dims: number[],
    ) {
      return new ort.Tensor(type, data, dims);
    }
    feeds["input"] = tensor(
      "int64",
      BigInt64Array.from(ids, (x) => BigInt(x)),
      [1, ids.length],
    );
    feeds["input_lengths"] = tensor(
      "int64",
      BigInt64Array.of(BigInt(ids.length)),
      [1],
    );
    feeds["scales"] = tensor(
      "float32",
      Float32Array.of(
        c.config.inference.noise_scale,
        lengthScale,
        c.config.inference.noise_w,
      ),
      [3],
    );
    if (c.session.inputNames.includes("sid"))
      feeds["sid"] = tensor("int64", BigInt64Array.of(0n), [1]);
    const out = await c.session.run(feeds);
    const first = Object.values(out)[0]!;
    const audio = Float32Array.from(first.data as Float32Array);
    // Piper scales every utterance to full scale; keep a little headroom.
    let peak = 0.01;
    for (const x of audio) peak = Math.max(peak, Math.abs(x));
    const gain = 0.95 / peak;
    for (let i = 0; i < audio.length; i++) audio[i]! *= gain;
    return audio;
  }

  async speak(
    req: SpeakRequest,
    onChunk: (c: AudioChunk) => void,
  ): Promise<void> {
    if (this.disposed) throw new Error("Adapter is disposed");
    if (!this.espeak || !this.ort) throw new Error("Model is not loaded");
    const voice = PIPER_VOICES.find((v) => v.id === req.voiceId);
    if (!voice) throw new Error(`Unknown Piper voice ${req.voiceId}`);
    const speed =
      typeof req.settings["speed"] === "number" &&
      Number.isFinite(req.settings["speed"])
        ? Math.min(2, Math.max(0.5, req.settings["speed"]))
        : 1;
    const v = await this.useVoice(req.voiceId, req.signal);
    const sampleRate = v.config.audio.sample_rate;
    const lang = voice.language.split("-")[0]!;
    const chunks = prepareChunks(req.text, (t) => normalize(t, lang), {
      maxChars: this.limits.maxChars,
      firstMaxChars: FIRST_CHUNK_CHARS,
    });
    for (const c of chunks) {
      if (req.signal.aborted) return;
      const sentences = await this.espeak.phonemizeSentences(
        c.spoken,
        v.config.espeak.voice,
      );
      const parts: Float32Array[] = [];
      for (const s of sentences) {
        if (req.signal.aborted) return;
        const ids = phonemesToIds(s, v.config.phoneme_id_map);
        if (ids.length <= 3) continue;
        if (parts.length)
          parts.push(
            new Float32Array(Math.round(SENTENCE_GAP_SEC * sampleRate)),
          );
        parts.push(
          await this.run(v, ids, v.config.inference.length_scale / speed),
        );
      }
      const audio = new Float32Array(parts.reduce((n, p) => n + p.length, 0));
      let at = 0;
      for (const p of parts) {
        audio.set(p, at);
        at += p.length;
      }
      if (req.signal.aborted) return;
      onChunk({
        index: c.index,
        total: c.total,
        text: c.text,
        start: c.start,
        end: c.end,
        audio,
        sampleRate,
      });
    }
  }

  dispose(): void {
    this.disposed = true;
    this.current = null;
    this.espeak = null;
  }
}
