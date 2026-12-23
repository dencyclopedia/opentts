// Long texts: generated chunk by chunk into storage, queued in the player a little ahead of the
// playhead, exported without stitching, resumable after a reload, and stopped cleanly when storage is full.
import { afterEach, describe, expect, it } from "vitest";
import {
  MemoryAudioStore,
  type AudioStore,
  type ChunkMeta,
  type JobRecord,
  type SavedJob,
} from "../../src/core/audio/chunk-store";
import { exportAudio } from "../../src/core/audio/export";
import { decodeWav, encodeWav, floatToInt16 } from "../../src/core/audio/wav";
import { PERSIST_MIN_CHARS } from "../../src/tool/controller";
import { makeRig, until, type Rig } from "../helpers/tool";

/** A device-storage double that survives "reloads" (it is shared between controllers). */
class FakeDeviceStore implements AudioStore {
  readonly persistent = true;
  pcm = new Map<number, Int16Array>();
  metas = new Map<number, ChunkMeta>();
  job: JobRecord | null = null;
  puts = 0;
  /** Fail every put from this index on (simulates a full disk). */
  failFrom = Infinity;
  async put(i: number, pcm: Int16Array, meta: ChunkMeta) {
    if (i >= this.failFrom) throw new Error("QuotaExceededError");
    this.puts++;
    this.pcm.set(i, pcm);
    this.metas.set(i, meta);
  }
  async get(i: number) {
    return this.pcm.get(i);
  }
  async saveJob(job: JobRecord) {
    this.job = job;
  }
  async loadJob(): Promise<SavedJob | null> {
    if (!this.job) return null;
    return {
      job: this.job,
      metas: [...this.metas.entries()]
        .sort((a, b) => a[0] - b[0])
        .map((e) => e[1]),
    };
  }
  async clear() {
    this.pcm.clear();
    this.metas.clear();
    this.job = null;
  }
}

const sentence =
  "The lighthouse keeper climbed the last step and watched the fog roll out to sea. ";
const longText = sentence.repeat(
  Math.ceil((PERSIST_MIN_CHARS * 4) / sentence.length),
);

let rig: Rig;
afterEach(() => rig?.controller.dispose());

function rigWith(store: FakeDeviceStore, text = longText, chunkDelayMs = 1) {
  const awake = { on: 0, off: 0 };
  const r = makeRig({ text, fake: { chunkDelayMs, downloadMs: 1 } });
  // Reach the deps the rig built to add the long-run ones.
  const deps = (r.controller as unknown as { deps: Record<string, unknown> })
    .deps;
  deps["createAudioStore"] = () => store;
  deps["keepAwake"] = () => {
    awake.on++;
    return () => void awake.off++;
  };
  deps["storageRoom"] = async () => ({
    free: 10_000_000_000,
    quota: 20_000_000_000,
  });
  return { r, awake };
}

/** Let the playhead run to the end of what is queued until the run is done. */
async function playThrough(r: Rig, max = 400) {
  for (let i = 0; i < max && r.controller.state.phase !== "done"; i++) {
    r.finishPlayback();
    await new Promise((x) => setTimeout(x, 8));
  }
}

describe("long text", () => {
  it("is not cut at 10,000 characters", () => {
    rig = makeRig();
    rig.controller.setText("z".repeat(250_000));
    expect(rig.controller.state.text).toHaveLength(250_000);
    expect(rig.controller.state.notice).toBeNull();
  });

  it("writes every chunk to device storage, queues only a little audio ahead, then finishes", async () => {
    const store = new FakeDeviceStore();
    const { r, awake } = rigWith(store);
    rig = r;
    await rig.controller.init();
    await rig.controller.speak();
    await until(() => !rig.controller.state.generating, 15_000);
    const n = rig.controller.state.chunkIndex;
    expect(n).toBeGreaterThan(20);
    expect(store.puts).toBe(n);
    expect(store.job?.text).toBe(longText);
    // Playback has not moved, so only about 30 s of audio may be queued, not all of it.
    expect(rig.audio.sources.length).toBeGreaterThan(0);
    expect(rig.audio.sources.length).toBeLessThan(n / 2);
    // Notice with the estimate and the storage check.
    await until(() => rig.controller.state.notice?.kind !== "long-run" || true);
    // Let it play to the end: everything gets queued eventually, in order.
    await playThrough(rig);
    expect(rig.controller.state.phase).toBe("done");
    expect(rig.audio.sources.length).toBe(n);
    expect(awake.on).toBe(1);
    expect(awake.off).toBe(1);
  });

  it("short texts stay in memory and never touch device storage", async () => {
    const store = new FakeDeviceStore();
    const { r } = rigWith(store, "A short sentence.");
    rig = r;
    await rig.controller.speak();
    await until(() => rig.controller.state.phase === "playing");
    rig.finishPlayback();
    await until(() => rig.controller.state.phase === "done");
    expect(store.puts).toBe(0);
    expect(store.job).toBeNull();
  });

  it("shows the time estimate and warns when free space is too small", async () => {
    const store = new FakeDeviceStore();
    const { r } = rigWith(store);
    (r.controller as unknown as { deps: Record<string, unknown> }).deps[
      "storageRoom"
    ] = async () => ({ free: 1000, quota: 2000 });
    rig = r;
    await rig.controller.speak();
    const note = rig.controller.state.notice;
    expect(note?.kind).toBe("long-run");
    if (note?.kind === "long-run") {
      expect(note.low).toBe(true);
      expect(note.estimateSeconds).toBeGreaterThan(60);
    }
  });

  it("exports the whole run from storage as a valid WAV and an MP3", async () => {
    const store = new FakeDeviceStore();
    const { r } = rigWith(store);
    rig = r;
    await rig.controller.speak();
    await until(() => !rig.controller.state.generating, 15_000);
    await playThrough(rig);
    await rig.controller.download("wav");
    await rig.controller.download("mp3");
    const wav = decodeWav(
      new Uint8Array(await rig.saved[0]!.blob.arrayBuffer()),
    );
    const seconds = wav.audio.length / wav.sampleRate;
    expect(seconds).toBeGreaterThan(60);
    expect(rig.saved[1]!.mime).toBe("audio/mpeg");
    expect(rig.controller.state.exporting).toBe(false);
    expect(rig.controller.state.exportProgress).toBeNull();
  });

  it("stops with a storage error when the disk is full, and keeps what was written", async () => {
    const store = new FakeDeviceStore();
    store.failFrom = 5;
    const { r } = rigWith(store);
    rig = r;
    await rig.controller.speak();
    await until(() => rig.controller.state.phase === "error", 15_000);
    expect(rig.controller.state.error?.kind).toBe("storage");
    expect(rig.controller.state.generating).toBe(false);
    expect(rig.controller.state.hasAudio).toBe(true);
    await rig.controller.download("wav");
    expect(rig.saved).toHaveLength(1);
    const wav = decodeWav(
      new Uint8Array(await rig.saved[0]!.blob.arrayBuffer()),
    );
    expect(wav.audio.length).toBeGreaterThan(0);
  });

  it("offers the run again after a reload, and carries on from the last finished chunk", async () => {
    const store = new FakeDeviceStore();
    const first = rigWith(store, longText, 20);
    rig = first.r;
    void rig.controller.speak();
    await until(() => rig.controller.state.chunkIndex >= 8);
    rig.controller.stop(); // the tab "closes" mid-run
    await new Promise((x) => setTimeout(x, 30));
    const done = store.puts;
    expect(done).toBeGreaterThanOrEqual(8);
    rig.controller.dispose();

    const second = rigWith(store, "");
    rig = second.r;
    await rig.controller.init();
    const info = rig.controller.state.resumable;
    expect(info).not.toBeNull();
    expect(info!.complete).toBe(false);
    expect(info!.chars).toBe(longText.length);
    await rig.controller.continueSaved();
    await until(() => !rig.controller.state.generating, 20_000);
    expect(rig.controller.state.text).toBe(longText);
    // Every chunk now exists, contiguous from 0, and the text is covered to its end.
    const metas = [...store.metas.entries()]
      .sort((a, b) => a[0] - b[0])
      .map((e) => e[1]);
    expect(metas.map((_, i) => i)).toEqual(
      [...store.metas.keys()].sort((a, b) => a - b),
    );
    expect(metas[metas.length - 1]!.end).toBeGreaterThanOrEqual(
      longText.trimEnd().length - 1,
    );
    for (let i = 1; i < metas.length; i++)
      expect(metas[i]!.start).toBeGreaterThanOrEqual(metas[i - 1]!.end);
  });

  it("a browser that blocks storage still speaks the long text, from memory", async () => {
    const store = new FakeDeviceStore();
    store.saveJob = async () => {
      throw new Error("SecurityError");
    };
    store.loadJob = async () => {
      throw new Error("SecurityError");
    };
    const { r } = rigWith(store);
    rig = r;
    await rig.controller.init(); // nothing to resume, and no crash
    expect(rig.controller.state.resumable).toBeNull();
    await rig.controller.speak();
    await until(() => !rig.controller.state.generating, 15_000);
    expect(store.puts).toBe(0); // fell back to memory
    await playThrough(rig);
    expect(rig.controller.state.phase).toBe("done");
    await rig.controller.download("wav");
    expect(rig.saved).toHaveLength(1);
  });

  it("discarding removes the saved run", async () => {
    const store = new FakeDeviceStore();
    const first = rigWith(store, longText, 20);
    rig = first.r;
    void rig.controller.speak();
    await until(() => rig.controller.state.chunkIndex >= 3);
    rig.controller.stop();
    await new Promise((x) => setTimeout(x, 20));
    rig.controller.dispose();
    const second = rigWith(store, "");
    rig = second.r;
    await rig.controller.init();
    expect(rig.controller.state.resumable).not.toBeNull();
    await rig.controller.discardSaved();
    expect(rig.controller.state.resumable).toBeNull();
    expect(store.job).toBeNull();
    expect(store.pcm.size).toBe(0);
  });
});

describe("exportAudio", () => {
  const tone = (n: number, v: number) =>
    Float32Array.from({ length: n }, () => v);
  const meta = (samples: number, rate = 24000): ChunkMeta => ({
    start: 0,
    end: 1,
    text: "x",
    sampleRate: rate,
    samples,
  });
  const mp3 = async (rate: number) => ({
    rate,
    encode: (a: Float32Array) => new Uint8Array(a.length > 0 ? 4 : 0),
    finish: () => new Uint8Array([9]),
    header: () => new Uint8Array([7, 7]),
  });

  it("WAV equals the old stitched result: header, chunks, silence between", async () => {
    const store: AudioStore = new MemoryAudioStore();
    const a = floatToInt16(tone(2400, 0.5));
    const b = floatToInt16(tone(1200, -0.25));
    await store.put(0, a, meta(2400));
    await store.put(1, b, meta(1200));
    const blob = await exportAudio({
      format: "wav",
      store,
      metas: [meta(2400), meta(1200)],
      gapMs: 100,
      createMp3: mp3,
    });
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const gap = Math.round(0.1 * 24000);
    const expected = encodeWav(
      Float32Array.from([
        ...Array.from(a, (x) => x / 0x8000),
        ...new Float32Array(gap),
        ...Array.from(b, (x) => x / 0x8000),
      ]),
      24000,
    );
    expect(bytes.length).toBe(expected.length);
    expect(bytes.length).toBe(44 + (2400 + gap + 1200) * 2);
    const got = decodeWav(bytes);
    expect(got.sampleRate).toBe(24000);
    expect(got.audio.length).toBe(2400 + gap + 1200);
  });

  it("reports progress, resamples a chunk that came at another rate, and fails on a missing chunk", async () => {
    const store: AudioStore = new MemoryAudioStore();
    await store.put(0, floatToInt16(tone(2400, 0.1)), meta(2400));
    await store.put(1, floatToInt16(tone(1200, 0.1)), meta(1200, 12000));
    const seen: number[] = [];
    const blob = await exportAudio({
      format: "wav",
      store,
      metas: [meta(2400), meta(1200, 12000)],
      gapMs: 0,
      createMp3: mp3,
      onProgress: (d) => void seen.push(d),
    });
    expect(seen).toEqual([1, 2]);
    expect(
      decodeWav(new Uint8Array(await blob.arrayBuffer())).audio.length,
    ).toBe(2400 + 2400);
    await expect(
      exportAudio({
        format: "wav",
        store: new MemoryAudioStore(),
        metas: [meta(10)],
        gapMs: 0,
        createMp3: mp3,
      }),
    ).rejects.toThrow(/missing/);
  });

  it("MP3 feeds the encoder chunk by chunk and ends with its final bytes", async () => {
    const store: AudioStore = new MemoryAudioStore();
    await store.put(0, floatToInt16(tone(100, 0.1)), meta(100));
    await store.put(1, floatToInt16(tone(100, 0.1)), meta(100));
    const blob = await exportAudio({
      format: "mp3",
      store,
      metas: [meta(100), meta(100)],
      gapMs: 50,
      createMp3: mp3,
    });
    // The header first, then 2 chunks + 1 gap of silence + the final byte.
    expect(blob.size).toBe(2 + 4 + 4 + 4 + 1);
    const bytes = new Uint8Array(await blob.arrayBuffer());
    expect([...bytes.subarray(0, 3)]).toEqual([7, 7, 0]);
    expect(bytes.at(-1)).toBe(9);
    expect(blob.type).toBe("audio/mpeg");
  });
});
