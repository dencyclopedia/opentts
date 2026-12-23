// The tool's brain: one state machine for download, load, generate, play and export, with no
// React in it. The island renders `ToolState`; tests drive the controller directly.
// States: docs/DESIGN.md §7.3.
import type { Device, LoadResult } from "../core/adapter";
import {
  clearGpuFailed,
  hasGpuFailed,
  markGpuFailed,
  pickDevice,
  type DeviceInfo,
  type DevicePreference,
  type KeyValueStore,
} from "../core/device";
import { splitSentences } from "../core/chunker";
import {
  emptyTimeline,
  extendTimeline,
  type TimedChunk,
  type Timeline,
} from "../core/timing";
import type { EngineClient } from "../core/engine-client";
import {
  MemoryAudioStore,
  type AudioStore,
  type ChunkMeta,
} from "../core/audio/chunk-store";
import { exportAudio } from "../core/audio/export";
import type { Mp3Stream } from "../core/audio/mp3";
import type {
  PlayerEvents,
  PlayerState,
  StreamingPlayer,
} from "../core/audio/player";
import { createStore, type Store } from "../core/store";
import { lengthBucket, type ProductEvent } from "../core/events";
import { TOOL_TEXT_CEILING } from "../site.config";
import { smallerAlternative, type ToolModel } from "./catalog";
import {
  loadSettings,
  resetSettings,
  saveSettings,
  switchSettings,
  type SettingValues,
} from "./settings";

export type Phase =
  | "idle"
  | "downloading"
  | "preparing"
  | "starting"
  | "playing"
  | "paused"
  | "done"
  | "error";

export type ErrorKind =
  "oom" | "download" | "unsupported" | "offline" | "storage" | "unknown";

export interface ToolError {
  kind: ErrorKind;
  /** Short code for bug reports. */
  code: string;
  detail?: string;
}

type Notice =
  | { kind: "gpu-fallback" }
  | { kind: "slow"; suggestion: { modelId: string; name: string } | null }
  | { kind: "setting-dropped"; labels: string[] }
  /** A long text: about how long the audio is, and the free space it needs on this device. */
  | {
      kind: "long-run";
      estimateSeconds: number;
      needBytes: number;
      freeBytes: number | null;
      low: boolean;
    }
  | { kind: "text-trimmed"; limit: number };

/** A run left on this device by an earlier visit (long texts are kept so a reload can carry on). */
interface ResumeInfo {
  chars: number;
  /** Characters already spoken. */
  done: number;
  complete: boolean;
}

/** Texts at least this long are generated into this device's storage and can be resumed. */
export const PERSIST_MIN_CHARS = 5_000;
/** From this length on the run is "long": time estimate, storage check, screen kept awake. */
export const LONG_RUN_CHARS = 5_000;
/** Beyond this the live word highlight is off (it mirrors the whole text on every frame). */
export const HIGHLIGHT_MAX_CHARS = 60_000;
/** Seconds of audio kept queued in the player ahead of the playhead. */
const AHEAD_SECONDS = 30;
/** Audio held in memory for chunks not yet played, before older ones are dropped (floats, bytes). */
const HOT_LIMIT_BYTES = 16 * 1024 * 1024;
/** Spoken characters per second at normal speed (about 150 words a minute); only for estimates. */
const CHARS_PER_SECOND = 15;

export interface RunStats {
  audioSeconds: number;
  generationSeconds: number;
  device: Device;
}

export interface ToolState {
  modelId: string;
  voiceId: string;
  text: string;
  settings: SettingValues;
  /** Seconds of silence between sentences in exports. */
  pauseMs: number;
  format: "mp3" | "wav";
  devicePreference: DevicePreference;
  /** Model weights are on this device. */
  cached: boolean;
  online: boolean;
  phase: Phase;
  loadedBytes: number;
  totalBytes: number;
  etaSeconds: number | null;
  device: Device | null;
  position: number;
  duration: number;
  chunkIndex: number;
  chunkTotal: number;
  hasAudio: boolean;
  stats: RunStats | null;
  notice: Notice | null;
  error: ToolError | null;
  exporting: boolean;
  /** 0 to 1 while an export runs. */
  exportProgress: number | null;
  /** The engine is still producing audio (playback may be running behind or ahead of it). */
  generating: boolean;
  /** Offset in the text reached so far, where this run began, seconds spent, and the estimate left. */
  genDone: number;
  genFrom: number;
  genElapsed: number;
  genEta: number | null;
  resumable: ResumeInfo | null;
  recent: string[];
  /** Word and sentence timing of what is playing, for the live highlight. */
  timeline: Timeline;
  /** The text the audio was generated from; the highlight only applies while the text still matches. */
  generatedText: string | null;
}

export interface DownloadedModel {
  modelId: string;
  name: string;
  bytes: number;
}

export interface SavedFile {
  blob: Blob;
  name: string;
  mime: string;
}

export interface ControllerDeps {
  catalog: ToolModel[];
  createClient(model: ToolModel): EngineClient;
  createPlayer(events: PlayerEvents): StreamingPlayer;
  probe(): Promise<DeviceInfo>;
  kv: KeyValueStore | null;
  /** With a voice: is what this voice needs on the device? Without: any file of the model. */
  isCached(model: ToolModel, voiceId?: string): Promise<boolean>;
  markCached(model: ToolModel): Promise<void>;
  listDownloaded(): Promise<DownloadedModel[]>;
  removeDownloaded(model: ToolModel): Promise<void>;
  /** A streaming MP3 encoder (the export feeds it chunk by chunk). */
  createMp3(sampleRate: number): Promise<Mp3Stream>;
  /** Storage that survives a reload, for long texts. Without it long texts stay in memory. */
  createAudioStore?(): AudioStore;
  /** Keep the screen awake during a long run; returns the release function. */
  keepAwake?(): () => void;
  /** Free space this site may use, for the warning before a long run. */
  storageRoom?(): Promise<{ free: number | null; quota: number | null }>;
  save(file: SavedFile): void;
  isOnline(): boolean;
  now(): number;
  /** Product event hook (counts only, never text); the browser wires it to `track`. */
  track?(e: ProductEvent): void;
  /** Largest text accepted (default `TOOL_TEXT_CEILING`, a guard, not a product limit). */
  textLimit?: number;
  /** Poll interval for the progress readout. */
  tickMs?: number;
}

const toTimed = (m: ChunkMeta, index: number): TimedChunk => ({
  index,
  start: m.start,
  end: m.end,
  text: m.text,
  duration: m.samples / m.sampleRate,
  words: m.words,
});

const int16ToFloat = (pcm: Int16Array): Float32Array => {
  const out = new Float32Array(pcm.length);
  for (let i = 0; i < pcm.length; i++) out[i] = pcm[i]! / 0x8000;
  return out;
};
const floatToInt16 = (audio: Float32Array): Int16Array => {
  const out = new Int16Array(audio.length);
  for (let i = 0; i < audio.length; i++) {
    const v = Math.max(-1, Math.min(1, audio[i]!));
    out[i] = v < 0 ? Math.round(v * 0x8000) : Math.round(v * 0x7fff);
  }
  return out;
};

const BUSY: Phase[] = [
  "downloading",
  "preparing",
  "starting",
  "playing",
  "paused",
];
export const isBusy = (p: Phase): boolean => BUSY.includes(p);

/** Start of the sentence that contains `offset` (0 when there is none). */
export function sentenceStart(text: string, offset: number): number {
  let start = 0;
  for (const sen of splitSentences(text)) {
    if (sen.start <= offset) start = sen.start;
    else break;
  }
  return start;
}

export class ToolController {
  readonly store: Store<ToolState>;
  private client: EngineClient | null = null;
  private player: StreamingPlayer | null = null;
  private loadedModelId: string | null = null;
  private metas: ChunkMeta[] = [];
  private audioStore: AudioStore = new MemoryAudioStore();
  /** The device-storage store, created on first long run. */
  private idb: AudioStore | null = null;
  /** Float audio of chunks that are not yet queued in the player (dropped when over the budget). */
  private hot = new Map<number, Float32Array>();
  private hotBytes = 0;
  private persisted = new Set<number>();
  private writes: Promise<void> = Promise.resolve();
  private storeFailed = false;
  /** Next chunk to queue in the player. */
  private cursor = 0;
  private feeding = false;
  private feedAgain = false;
  private tl: Timeline = { words: [], chunks: [] };
  private releaseAwake: (() => void) | null = null;
  private genT0 = 0;
  private complete = false;
  private replaying = false;
  /** Offset in the text where the current audio starts (0 unless speaking from a sentence). */
  private base = 0;
  private abort: AbortController | null = null;
  private ticker: ReturnType<typeof setInterval> | null = null;
  private stats: RunStats | null = null;
  private run = 0; // bumped on every speak/stop so stale async work can tell it is stale
  private readonly limit: number;

  constructor(
    private readonly deps: ControllerDeps,
    initial: { modelId: string; voiceId: string; text?: string },
  ) {
    this.limit = deps.textLimit ?? TOOL_TEXT_CEILING;
    const model = this.modelById(initial.modelId);
    this.store = createStore<ToolState>({
      modelId: model.id,
      voiceId: initial.voiceId,
      text: (initial.text ?? "").slice(0, this.limit),
      settings: loadSettings(deps.kv, model.id, model.settings),
      pauseMs: 250,
      format: "mp3",
      devicePreference: this.readPreference(),
      cached: false,
      online: deps.isOnline(),
      phase: "idle",
      loadedBytes: 0,
      totalBytes: 0,
      etaSeconds: null,
      device: null,
      position: 0,
      duration: 0,
      chunkIndex: 0,
      chunkTotal: 0,
      hasAudio: false,
      stats: null,
      notice: null,
      error: null,
      exporting: false,
      exportProgress: null,
      generating: false,
      genDone: 0,
      genFrom: 0,
      genElapsed: 0,
      genEta: null,
      resumable: null,
      recent: this.readRecent(),
      timeline: emptyTimeline,
      generatedText: null,
    });
  }

  // ----- helpers -------------------------------------------------------------------------

  get state(): ToolState {
    return this.store.getState();
  }
  get catalog(): ToolModel[] {
    return this.deps.catalog;
  }
  get model(): ToolModel {
    return this.modelById(this.state.modelId);
  }
  private modelById(id: string): ToolModel {
    const m =
      this.deps.catalog.find((x) => x.id === id) ?? this.deps.catalog[0];
    if (!m) throw new Error("The tool has no models");
    return m;
  }
  private set(patch: Partial<ToolState>) {
    this.store.setState(patch);
  }
  private readPreference(): DevicePreference {
    const v = this.deps.kv?.getItem("device-pref");
    return v === "cpu" || v === "gpu" ? v : "auto";
  }
  private readRecent(): string[] {
    try {
      const v = JSON.parse(
        this.deps.kv?.getItem("recent-voices") ?? "[]",
      ) as unknown;
      return Array.isArray(v)
        ? v.filter((x): x is string => typeof x === "string").slice(0, 5)
        : [];
    } catch {
      return [];
    }
  }

  // ----- lifecycle -----------------------------------------------------------------------

  /** Find out whether the current model is already on this device. */
  async init(): Promise<void> {
    this.set({
      cached: await this.deps.isCached(this.model, this.state.voiceId),
    });
    await this.findSaved();
  }

  /** Look for a long run left on this device by an earlier visit. */
  private async findSaved(): Promise<void> {
    const store = this.deps.createAudioStore ? this.persistent() : null;
    if (!store) return;
    try {
      const saved = await store.loadJob();
      if (!saved || saved.metas.length === 0) return;
      const last = saved.metas[saved.metas.length - 1]!;
      this.set({
        resumable: {
          chars: saved.job.text.length,
          done: last.end,
          complete: last.end >= saved.job.text.trimEnd().length,
        },
      });
    } catch {
      /* storage blocked: nothing to resume */
    }
  }

  private persistent(): AudioStore | null {
    return (this.idb ??= this.deps.createAudioStore?.() ?? null);
  }

  dispose(): void {
    this.run++;
    this.abort?.abort();
    this.stopTicker();
    this.releaseAwake?.();
    this.releaseAwake = null;
    this.player?.stop();
    this.client?.dispose();
    this.client = null;
    this.player = null;
  }

  setOnline(online: boolean): void {
    this.set({ online });
    if (online && this.state.error?.kind === "offline")
      this.set({ error: null, phase: "idle" });
  }

  // ----- inputs --------------------------------------------------------------------------

  setText(text: string): void {
    const trimmed = text.length > this.limit;
    this.set({
      text: trimmed ? text.slice(0, this.limit) : text,
      ...(trimmed
        ? { notice: { kind: "text-trimmed", limit: this.limit } as Notice }
        : {}),
    });
  }
  get textLimit(): number {
    return this.limit;
  }

  setSetting(key: string, value: unknown): void {
    const settings = { ...this.state.settings, [key]: value };
    this.set({ settings });
    saveSettings(this.deps.kv, this.state.modelId, settings);
  }
  /** Start a language page in its language without saving it as the visitor's own choice. */
  presetSetting(key: string, value: unknown): void {
    this.set({ settings: { ...this.state.settings, [key]: value } });
  }
  resetSettings(): void {
    const settings = resetSettings(this.model.settings);
    this.set({ settings });
    saveSettings(this.deps.kv, this.state.modelId, settings);
  }
  setPauseMs(pauseMs: number): void {
    this.set({ pauseMs });
  }
  setFormat(format: "mp3" | "wav"): void {
    this.set({ format });
  }

  setDevicePreference(pref: DevicePreference): void {
    try {
      this.deps.kv?.setItem("device-pref", pref);
    } catch {
      /* ignore */
    }
    if (pref === "gpu")
      clearGpuFailed(this.deps.kv, this.model.id, this.model.revision);
    this.set({ devicePreference: pref });
    this.resetEngine(); // the engine is rebuilt on the next Speak
  }

  /** Select a voice; choosing one of another model switches the model (settings are per model). */
  async selectVoice(modelId: string, voiceId: string): Promise<void> {
    const next = this.modelById(modelId);
    const switching = next.id !== this.state.modelId;
    if (isBusy(this.state.phase)) this.stop();
    if (switching) {
      const from = this.model;
      const fromValues = this.state.settings;
      this.resetEngine();
      const { values, dropped } = switchSettings(
        { settings: from.settings, values: fromValues },
        {
          settings: next.settings,
          saved: loadSettings(this.deps.kv, next.id, next.settings),
        },
      );
      this.set({
        modelId: next.id,
        settings: values,
        cached: await this.deps.isCached(next, voiceId),
        phase: "idle",
        error: null,
        device: null,
        stats: null,
        notice: dropped.length
          ? { kind: "setting-dropped", labels: dropped }
          : null,
      });
      this.clearAudio();
      this.set({
        hasAudio: false,
        position: 0,
        duration: 0,
        timeline: emptyTimeline,
        generatedText: null,
      });
    }
    const recent = [
      `${next.id}:${voiceId}`,
      ...this.state.recent.filter((r) => r !== `${next.id}:${voiceId}`),
    ].slice(0, 5);
    try {
      this.deps.kv?.setItem("recent-voices", JSON.stringify(recent));
      this.deps.kv?.setItem("voice", `${next.id}:${voiceId}`);
    } catch {
      /* ignore */
    }
    this.set({ voiceId, recent });
    if (!switching) {
      const cached = await this.deps.isCached(next, voiceId);
      if (this.state.modelId === next.id && this.state.voiceId === voiceId)
        this.set({ cached });
    }
  }

  dismissNotice(): void {
    this.set({ notice: null });
  }

  // ----- speak ---------------------------------------------------------------------------

  /** Speak the text, or from the sentence that contains `from` (a character offset). */
  async speak(opts: { from?: number } = {}): Promise<void> {
    const s = this.state;
    if (!s.text.trim()) return;
    if (isBusy(s.phase)) return;
    const run = ++this.run;
    this.player?.stop();
    this.clearAudio();
    this.replaying = false;
    this.base = opts.from ? sentenceStart(s.text, opts.from) : 0;
    this.stats = null;
    const remaining = s.text.length - this.base;
    // Long texts go to this device's storage (so a reload can carry on); short ones stay in memory.
    const store = remaining >= PERSIST_MIN_CHARS ? this.persistent() : null;
    this.audioStore = store ?? new MemoryAudioStore();
    this.set({
      timeline: emptyTimeline,
      generatedText: s.text,
      error: null,
      notice: null,
      hasAudio: false,
      stats: null,
      position: 0,
      duration: 0,
      chunkIndex: 0,
      chunkTotal: 0,
      genDone: this.base,
      genFrom: this.base,
      genElapsed: 0,
      genEta: null,
      resumable: null,
    });
    await this.idb?.clear().catch(() => undefined);
    if (store) {
      try {
        await store.saveJob({
          text: s.text,
          modelId: s.modelId,
          voiceId: s.voiceId,
          settings: s.settings,
          pauseMs: s.pauseMs,
          base: this.base,
          startedAt: Date.now(),
        });
      } catch {
        this.audioStore = new MemoryAudioStore(); // storage blocked: keep this run in memory
      }
    }
    if (run !== this.run) return;
    if (remaining >= LONG_RUN_CHARS) await this.warnLong(remaining, run);

    await this.begin(run, this.base, 0);
  }

  private async warnLong(chars: number, run: number): Promise<void> {
    const seconds = chars / CHARS_PER_SECOND;
    const needBytes = Math.round(seconds * 24_000 * 2);
    const room = this.audioStore.persistent
      ? await this.deps.storageRoom?.().catch(() => null)
      : null;
    if (run !== this.run) return;
    const free = room?.free ?? null;
    this.set({
      notice: {
        kind: "long-run",
        estimateSeconds: seconds,
        needBytes,
        freeBytes: free,
        low: free !== null && needBytes > free * 0.8,
      },
    });
  }

  /** Load the engine if needed, then generate from `from` (an offset in the text). */
  private async begin(
    run: number,
    from: number,
    cursor: number,
  ): Promise<void> {
    const s = this.state;
    if (!s.cached && !this.deps.isOnline()) {
      this.set({
        phase: "error",
        error: { kind: "offline", code: "E-OFFLINE" },
      });
      return;
    }
    if (this.loadedModelId !== this.model.id) {
      const ok = await this.ensureLoaded(run);
      if (!ok || run !== this.run) return;
    }
    await this.generate(run, from, cursor);
  }

  /** Drop the current run's audio (memory and the in-memory side of the stores). */
  private clearAudio(): void {
    this.metas = [];
    this.hot = new Map();
    this.hotBytes = 0;
    this.persisted = new Set();
    this.writes = Promise.resolve();
    this.storeFailed = false;
    this.cursor = 0;
    this.complete = false;
    this.tl = { words: [], chunks: [] };
    this.releaseAwake?.();
    this.releaseAwake = null;
    if (!this.audioStore.persistent) void this.audioStore.clear();
  }

  private resetEngine(): void {
    this.client?.dispose();
    this.client = null;
    this.loadedModelId = null;
    this.set({ device: null });
  }

  private async ensureLoaded(run: number): Promise<boolean> {
    const model = this.model;
    for (let attempt = 0; attempt < 2; attempt++) {
      this.client ??= this.deps.createClient(model);
      const client = this.client;
      let device: Device | null;
      try {
        const [caps, info] = await Promise.all([
          client.capabilities(),
          this.deps.probe(),
        ]);
        device = pickDevice({
          info,
          engine: caps,
          preference: this.state.devicePreference,
          gpuFailed: hasGpuFailed(this.deps.kv, model.id, model.revision),
        });
      } catch (e) {
        return this.fail("unknown", "E-CAPS", e);
      }
      if (run !== this.run) return false;
      if (!device) return this.fail("unsupported", "E-UNSUPPORTED");

      const cached = this.state.cached;
      const t0 = this.deps.now();
      this.abort = new AbortController();
      this.set({
        phase: cached ? "preparing" : "downloading",
        loadedBytes: 0,
        totalBytes: model.bytes,
        etaSeconds: null,
        device,
      });
      let result: LoadResult;
      try {
        result = await client.load({
          device,
          voiceId: this.state.voiceId,
          signal: this.abort.signal,
          onProgress: (loaded, total) => {
            if (run !== this.run) return;
            const elapsed = (this.deps.now() - t0) / 1000;
            const rate = elapsed > 0 ? loaded / elapsed : 0;
            this.set({
              loadedBytes: loaded,
              totalBytes: total,
              etaSeconds:
                rate > 0 && loaded < total ? (total - loaded) / rate : null,
              ...(loaded >= total && !cached
                ? { phase: "preparing" as const }
                : {}),
            });
          },
        });
      } catch (e) {
        if (run !== this.run) return false;
        return this.fail("unknown", "E-LOAD", e);
      }
      if (run !== this.run) return false;

      if (result.ok) {
        this.loadedModelId = model.id;
        await this.deps.markCached(model);
        // Some engines fetch the voice's own file only when it first speaks: not stored yet.
        const stored = await this.deps.isCached(model, this.state.voiceId);
        if (run !== this.run) return false;
        this.set({ cached: stored, device: result.device, etaSeconds: null });
        if (!model.fake)
          this.deps.track?.({ name: "model_loaded", model: model.id });
        return true;
      }
      switch (result.reason) {
        case "gpu-selfcheck-failed":
          markGpuFailed(this.deps.kv, model.id, model.revision);
          this.resetEngine();
          this.set({ notice: { kind: "gpu-fallback" } });
          continue; // second attempt picks the processor
        case "out-of-memory":
          return this.fail("oom", "E-OOM", result.detail);
        case "download-failed":
          return this.fail("download", "E-DOWNLOAD", result.detail);
        case "unsupported":
          return this.fail("unsupported", "E-UNSUPPORTED", result.detail);
        case "cancelled":
          this.set({ phase: "idle", loadedBytes: 0, etaSeconds: null });
          return false;
      }
    }
    return this.fail("unknown", "E-GPU-LOOP");
  }

  private fail(kind: ErrorKind, code: string, cause?: unknown): false {
    this.stopTicker();
    const detail =
      cause instanceof Error
        ? cause.message
        : typeof cause === "string"
          ? cause
          : undefined;
    this.set({
      phase: "error",
      error: { kind, code, ...(detail ? { detail } : {}) },
      etaSeconds: null,
    });
    return false;
  }

  private async generate(
    run: number,
    from: number,
    cursor: number,
  ): Promise<void> {
    const client = this.client;
    if (!client) return;
    const s = this.state;
    this.abort = new AbortController();
    const { signal } = this.abort;
    this.set({ phase: "starting", generating: true });
    this.startPlayback(run, cursor);
    this.startTicker();
    if (s.text.length - from >= LONG_RUN_CHARS && !this.releaseAwake)
      this.releaseAwake = this.deps.keepAwake?.() ?? null;
    const t0 = this.deps.now();
    this.genT0 = t0;
    const indexBase = this.metas.length;
    try {
      await client.speak(
        {
          text: s.text.slice(from),
          voiceId: s.voiceId,
          settings: s.settings,
          signal,
        },
        (c) => {
          if (run !== this.run || this.storeFailed) return;
          const meta: ChunkMeta = {
            start: c.start + from,
            end: c.end + from,
            text: c.text,
            sampleRate: c.sampleRate,
            samples: c.audio.length,
            words: c.words?.map((w) => ({
              ...w,
              start: w.start + from,
              end: w.end + from,
            })),
          };
          const i = this.metas.length;
          this.metas.push(meta);
          this.hot.set(i, c.audio);
          this.hotBytes += c.audio.byteLength;
          this.persist(i, c.audio, meta);
          const elapsed = (this.deps.now() - t0) / 1000;
          const total = s.text.length - from;
          const done = meta.end - from;
          this.set({
            hasAudio: true,
            cached: true, // it spoke, so everything this voice needs has arrived
            chunkIndex: i + 1,
            chunkTotal: indexBase + c.total,
            genDone: meta.end,
            genElapsed: elapsed,
            genEta:
              done > 0 && total > done
                ? (elapsed / done) * (total - done)
                : null,
          });
          void this.feed();
        },
      );
    } catch (e) {
      if (run !== this.run) return;
      this.player?.stop();
      this.releaseAwake?.();
      this.releaseAwake = null;
      this.set({ generating: false });
      this.fail("unknown", "E-SPEAK", e);
      return;
    }
    this.releaseAwake?.();
    this.releaseAwake = null;
    if (run !== this.run || signal.aborted) return;
    await this.writes;
    if (run !== this.run || this.storeFailed) return;

    const audioSeconds = this.metas.reduce(
      (n, m) => n + m.samples / m.sampleRate,
      0,
    );
    this.stats = {
      audioSeconds,
      generationSeconds: (this.deps.now() - t0) / 1000,
      device: this.state.device ?? "wasm",
    };
    this.complete = true;
    this.set({ generating: false, genEta: null });
    await this.feed();
  }

  /** A fresh player for this run, queueing from chunk `cursor`. */
  private startPlayback(run: number, cursor: number): void {
    this.player?.stop();
    this.player = this.deps.createPlayer({
      onState: (ps) => this.onPlayerState(ps, run),
    });
    this.cursor = cursor;
    this.tl = { words: [], chunks: [] };
    this.set({ timeline: emptyTimeline, position: 0, duration: 0 });
  }

  /** Keep the player topped up with the next chunks, reading them back from the store if needed. */
  private async feed(): Promise<void> {
    if (this.feeding) {
      this.feedAgain = true;
      return;
    }
    this.feeding = true;
    try {
      do {
        this.feedAgain = false;
        for (;;) {
          const player = this.player;
          const run = this.run;
          if (!player || this.cursor >= this.metas.length) break;
          if (player.buffered >= AHEAD_SECONDS) break;
          const i = this.cursor;
          const meta = this.metas[i]!;
          let audio = this.hot.get(i);
          if (!audio) {
            const pcm = await this.audioStore.get(i);
            if (run !== this.run || player !== this.player) {
              this.feedAgain = true;
              break;
            }
            if (!pcm) {
              this.player?.stop();
              this.fail("storage", "E-STORE-READ");
              return;
            }
            audio = int16ToFloat(pcm);
          }
          if (this.cursor !== i) continue; // the playhead moved while reading
          this.cursor = i + 1;
          if (this.hot.delete(i)) this.hotBytes -= audio.byteLength;
          player.enqueue({ audio, sampleRate: meta.sampleRate, index: i });
          if (this.state.text.length <= HIGHLIGHT_MAX_CHARS)
            this.tl = extendTimeline(this.tl, toTimed(meta, i));
          this.set({
            hasAudio: true,
            duration: player.duration,
            ...(this.state.text.length <= HIGHLIGHT_MAX_CHARS
              ? { timeline: this.tl }
              : {}),
            ...(this.state.phase === "starting"
              ? { phase: "playing" as const }
              : {}),
          });
        }
        if (this.complete && this.cursor >= this.metas.length && this.player)
          this.player.finish();
      } while (this.feedAgain);
    } finally {
      this.feeding = false;
    }
  }

  /** Write a finished chunk to the store, in order; a full or blocked store stops the run. */
  private persist(i: number, audio: Float32Array, meta: ChunkMeta): void {
    const store = this.audioStore;
    const pcm = floatToInt16(audio);
    this.writes = this.writes.then(async () => {
      if (store !== this.audioStore || this.storeFailed) return;
      try {
        await store.put(i, pcm, meta);
        this.persisted.add(i);
        this.evictHot();
      } catch (e) {
        this.onStoreError(i, e);
      }
    });
  }

  private evictHot(): void {
    if (this.hotBytes <= HOT_LIMIT_BYTES) return;
    for (const [i, a] of this.hot) {
      if (this.hotBytes <= HOT_LIMIT_BYTES) break;
      if (i < this.cursor + 1 || !this.persisted.has(i)) continue;
      this.hot.delete(i);
      this.hotBytes -= a.byteLength;
    }
  }

  private onStoreError(index: number, cause: unknown): void {
    if (this.storeFailed) return;
    this.storeFailed = true;
    this.abort?.abort();
    this.player?.stop();
    this.stopTicker();
    this.releaseAwake?.();
    this.releaseAwake = null;
    this.metas.length = Math.min(this.metas.length, index);
    this.set({ generating: false, hasAudio: this.metas.length > 0 });
    this.fail("storage", "E-STORAGE", cause);
  }

  private onPlayerState(ps: PlayerState, run: number): void {
    if (run !== this.run) return;
    if (ps === "paused") this.set({ phase: "paused" });
    else if (ps === "playing" && this.state.phase === "paused")
      this.set({ phase: "playing" });
    else if (ps === "ended") {
      this.stopTicker();
      const stats = this.stats;
      const slow =
        !this.replaying &&
        stats !== null &&
        stats.audioSeconds >= 2 &&
        stats.generationSeconds > stats.audioSeconds;
      const alt = slow
        ? smallerAlternative(this.deps.catalog, this.model)
        : null;
      if (!this.replaying && !this.model.fake)
        this.deps.track?.({
          name: "audio_generated",
          model: this.state.modelId,
          voice: this.state.voiceId,
          detail: lengthBucket(this.state.text.length),
        });
      this.set({
        phase: "done",
        stats,
        position: this.player?.duration ?? this.state.duration,
        duration: this.player?.duration ?? this.state.duration,
        ...(slow
          ? {
              notice: {
                kind: "slow",
                suggestion: alt ? { modelId: alt.id, name: alt.name } : null,
              } as Notice,
            }
          : {}),
      });
    }
  }

  // ----- transport -----------------------------------------------------------------------

  /** Seconds played, read straight from the player (the state value updates every 100 ms). */
  livePosition(): number {
    return this.player?.position ?? 0;
  }

  /**
   * Replay from the sentence that contains a character offset (click in the text). With all audio
   * generated this restarts the player from that sentence at once; otherwise it generates again from
   * that sentence (the download then covers that run).
   */
  async replayFrom(offset: number): Promise<void> {
    const s = this.state;
    if (s.generatedText !== s.text || !s.text.trim()) return; // the text changed: nothing to replay
    if (
      s.phase === "downloading" ||
      s.phase === "preparing" ||
      s.phase === "starting"
    )
      return;
    const k = this.metaIndexForOffset(offset);
    if (this.complete && this.base === 0 && k >= 0) {
      const run = ++this.run;
      this.abort?.abort();
      this.player?.stop();
      this.stopTicker();
      this.replaying = true;
      this.startPlayback(run, k);
      this.set({ phase: "playing", notice: null });
      this.startTicker();
      await this.feed();
      return;
    }
    if (isBusy(s.phase)) this.stop();
    await this.speak({ from: offset });
  }

  /** Index of the chunk that contains a character offset, or the nearest one before it. */
  private metaIndexForOffset(offset: number): number {
    let best = -1;
    for (let i = 0; i < this.metas.length; i++) {
      const m = this.metas[i]!;
      if (offset >= m.start && offset < m.end) return i;
      if (m.start <= offset) best = i;
      else break;
    }
    return best;
  }

  async pause(): Promise<void> {
    await this.player?.pause();
  }
  async resume(): Promise<void> {
    await this.player?.resume();
  }
  async togglePause(): Promise<void> {
    if (this.state.phase === "playing") await this.pause();
    else if (this.state.phase === "paused") await this.resume();
  }

  /** Cancel a download or stop playback and generation. Generated audio stays downloadable. */
  stop(): void {
    this.run++;
    this.abort?.abort();
    this.player?.stop();
    this.stopTicker();
    const had = this.metas.length > 0;
    this.releaseAwake?.();
    this.releaseAwake = null;
    this.set({
      generating: false,
      genEta: null,
      phase: "idle",
      loadedBytes: 0,
      etaSeconds: null,
      position: 0,
      hasAudio: had,
    });
  }

  clearError(): void {
    this.set({ error: null, phase: "idle" });
  }

  private startTicker(): void {
    this.stopTicker();
    this.ticker = setInterval(() => {
      if (!this.player) return;
      this.set({
        position: this.player.position,
        duration: this.player.duration,
        ...(this.state.generating
          ? { genElapsed: (this.deps.now() - this.genT0) / 1000 }
          : {}),
      });
      if (this.cursor < this.metas.length) void this.feed();
    }, this.deps.tickMs ?? 100);
  }
  private stopTicker(): void {
    if (this.ticker) clearInterval(this.ticker);
    this.ticker = null;
  }

  // ----- export --------------------------------------------------------------------------

  /** Encode what has been generated and hand it to `save`, reading the chunks back one at a time. */
  async download(format: "mp3" | "wav" = this.state.format): Promise<void> {
    if (this.metas.length === 0 || this.state.exporting) return;
    this.set({ exporting: true, exportProgress: 0 });
    try {
      await this.writes;
      const base = `${this.state.modelId}-${this.state.voiceId}`;
      const blob = await exportAudio({
        format,
        store: this.audioStore,
        metas: this.metas,
        gapMs: this.state.pauseMs,
        createMp3: (rate) => this.deps.createMp3(rate),
        onProgress: (done, total) =>
          this.set({ exportProgress: total ? done / total : 1 }),
      });
      this.deps.save({
        blob,
        name: `${base}.${format}`,
        mime: format === "mp3" ? "audio/mpeg" : "audio/wav",
      });
      this.deps.track?.({ name: "download", detail: format });
    } catch (e) {
      this.set({
        error: {
          kind: "unknown",
          code: "E-EXPORT",
          detail: e instanceof Error ? e.message : String(e),
        },
      });
    } finally {
      this.set({ exporting: false, exportProgress: null });
    }
  }

  // ----- a long run left on this device -----------------------------------------------------

  /** Open the run an earlier visit left behind: carry on generating if it stopped, else make it playable. */
  async continueSaved(): Promise<void> {
    const store = this.deps.createAudioStore ? this.persistent() : null;
    if (!store || isBusy(this.state.phase)) return;
    const saved = await store.loadJob().catch(() => null);
    if (!saved || saved.metas.length === 0) {
      this.set({ resumable: null });
      return;
    }
    const { job, metas } = saved;
    const run = ++this.run;
    this.player?.stop();
    this.clearAudio();
    const model = this.deps.catalog.find((m) => m.id === job.modelId);
    if (!model) {
      this.set({ resumable: null });
      return;
    }
    if (model.id !== this.state.modelId) this.resetEngine();
    this.audioStore = store;
    this.metas = metas;
    this.persisted = new Set(metas.map((_, i) => i));
    this.base = job.base;
    this.replaying = false;
    const last = metas[metas.length - 1]!;
    const finishedAll = last.end >= job.text.trimEnd().length;
    this.set({
      modelId: model.id,
      voiceId: job.voiceId,
      text: job.text,
      settings: job.settings,
      pauseMs: job.pauseMs,
      generatedText: job.text,
      cached: await this.deps.isCached(model, job.voiceId),
      hasAudio: true,
      resumable: null,
      error: null,
      notice: null,
      stats: null,
      phase: "idle",
      chunkIndex: metas.length,
      chunkTotal: metas.length,
      genDone: last.end,
      genFrom: job.base,
      genElapsed: 0,
      genEta: null,
    });
    if (run !== this.run) return;
    if (finishedAll) {
      this.complete = true;
      return;
    }
    // Carry on after the last finished chunk; only the new audio plays.
    await this.begin(run, last.end, metas.length);
  }

  /** Delete the run an earlier visit left on this device. */
  async discardSaved(): Promise<void> {
    await this.idb?.clear().catch(() => undefined);
    this.set({ resumable: null });
  }

  // ----- downloaded models -----------------------------------------------------------------

  listDownloaded(): Promise<DownloadedModel[]> {
    return this.deps.listDownloaded();
  }

  async removeDownloaded(modelId: string): Promise<void> {
    const model = this.modelById(modelId);
    if (model.id === this.state.modelId) {
      if (isBusy(this.state.phase)) this.stop();
      this.resetEngine();
    }
    await this.deps.removeDownloaded(model);
    if (model.id === this.state.modelId) {
      this.set({ cached: false });
      if (this.state.error?.kind === "oom")
        this.set({ error: null, phase: "idle" });
    }
  }
}
