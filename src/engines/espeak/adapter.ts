// eSpeak NG as a speech engine: formant synthesis, robotic and tiny, for the robot voice tool and as
// a clearly labelled fallback. Everything runs in our WebAssembly build inside the engine worker.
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
import { IntegrityError } from "../../core/storage";
import { ESPEAK_FILES } from "./manifest";
import { openEspeak, type Espeak, type EspeakDeps } from "./phonemizer";

export interface EspeakAdapterDeps extends EspeakDeps {
  hasWebGPU(): boolean;
}

const num = (v: unknown, fallback: number, min: number, max: number) =>
  typeof v === "number" && Number.isFinite(v)
    ? Math.min(max, Math.max(min, v))
    : fallback;

export class EspeakAdapter implements Adapter {
  readonly limits = { maxChars: 400 };
  private espeak: Espeak | null = null;
  private disposed = false;

  constructor(private readonly deps: EspeakAdapterDeps) {}

  async capabilities(): Promise<Capabilities> {
    return { webgpu: false, wasm: true };
  }

  async load({ device, onProgress, signal }: LoadOptions): Promise<LoadResult> {
    if (device !== "wasm")
      return { ok: false, reason: "unsupported", detail: "CPU only" };
    const total = ESPEAK_FILES.filter(
      (f) => f.file === "espeak.wasm" || f.file === "base.pack",
    ).reduce((n, f) => n + f.bytes, 0);
    try {
      this.espeak = await openEspeak(this.deps, signal);
      onProgress(total, total);
      return { ok: true, device: "wasm" };
    } catch (e) {
      if (signal?.aborted) return { ok: false, reason: "cancelled" };
      const detail = e instanceof Error ? e.message : String(e);
      if (e instanceof IntegrityError || /download|HTTP|fetch/i.test(detail))
        return { ok: false, reason: "download-failed", detail };
      throw e;
    }
  }

  async speak(
    req: SpeakRequest,
    onChunk: (c: AudioChunk) => void,
  ): Promise<void> {
    if (this.disposed) throw new Error("Adapter is disposed");
    if (!this.espeak) throw new Error("Model is not loaded");
    // The voice id is the eSpeak language name, e.g. "en-us" or "de".
    const rate = Math.round(num(req.settings["rate"], 175, 80, 450));
    const pitch = Math.round(num(req.settings["pitch"], 50, 0, 99));
    const language = req.voiceId;
    const chunks = prepareChunks(
      req.text,
      (x) =>
        normalize(x, language.startsWith("en") ? "en" : language.slice(0, 2)),
      { maxChars: this.limits.maxChars },
    );
    for (const c of chunks) {
      if (req.signal.aborted) return;
      const { pcm, sampleRate } = await this.espeak.synthesize(
        c.spoken,
        language,
        rate,
        pitch,
      );
      if (req.signal.aborted) return;
      onChunk({
        index: c.index,
        total: c.total,
        text: c.text,
        start: c.start,
        end: c.end,
        audio: pcm,
        sampleRate,
      });
    }
  }

  dispose(): void {
    this.disposed = true;
    this.espeak = null;
  }
}
