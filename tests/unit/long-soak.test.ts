// Soak test: hours of audio through the real controller with a disk-backed store. Memory must stay
// flat (the audio lives on disk, only about 30 s is queued in the player) and the generated text must
// be covered end to end. Heavy (tens of seconds), so it runs with LONG_SOAK=1 (pnpm test:soak).
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import type {
  AudioStore,
  JobRecord,
  SavedJob,
} from "../../src/core/audio/chunk-store";
import { makeRig, until, type Rig } from "../helpers/tool";

class DiskStore implements AudioStore {
  readonly persistent = true;
  readonly dir = mkdtempSync(join(tmpdir(), "soak-"));
  count = 0;
  job: JobRecord | null = null;
  async put(i: number, pcm: Int16Array) {
    writeFileSync(
      join(this.dir, `${i}.pcm`),
      new Uint8Array(pcm.buffer, pcm.byteOffset, pcm.byteLength),
    );
    this.count++;
  }
  async get(i: number) {
    const b = readFileSync(join(this.dir, `${i}.pcm`));
    return new Int16Array(
      b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength),
    );
  }
  async saveJob(j: JobRecord) {
    this.job = j;
  }
  async loadJob(): Promise<SavedJob | null> {
    return null;
  }
  async clear() {}
  destroy() {
    rmSync(this.dir, { recursive: true, force: true });
  }
}

const sentence =
  "The lighthouse keeper climbed the last step and watched the fog roll out to sea. ";
let rig: Rig;
let store: DiskStore;
afterEach(() => {
  rig?.controller.dispose();
  store?.destroy();
});

describe.skipIf(!process.env["LONG_SOAK"])("soak", () => {
  it("150,000 characters (about 2.7 hours of audio): memory stays flat and every chunk is stored", async () => {
    store = new DiskStore();
    const text = sentence.repeat(Math.ceil(150_000 / sentence.length));
    rig = makeRig({ text, fake: { chunkDelayMs: 1, downloadMs: 1 } });
    const deps = (
      rig.controller as unknown as { deps: Record<string, unknown> }
    ).deps;
    deps["createAudioStore"] = () => store;
    const base = process.memoryUsage().arrayBuffers;
    let peak = 0;
    // Collect before sampling, so audio still referenced is counted and audio merely not yet freed is not.
    const gc = (globalThis as { gc?: () => void }).gc;
    const timer = setInterval(() => {
      gc?.();
      peak = Math.max(peak, process.memoryUsage().arrayBuffers - base);
    }, 100);
    await rig.controller.speak();
    await until(() => !rig.controller.state.generating, 280_000);
    const c = rig.controller as unknown as {
      hot: Map<number, unknown>;
      hotBytes: number;
      metas: unknown[];
    };
    gc?.();
    console.log(
      "after generation, extra MB",
      Math.round((process.memoryUsage().arrayBuffers - base) / 1e6),
      "peak so far",
      Math.round(peak / 1e6),
    );
    console.log(
      "gc exposed:",
      typeof gc,
      "| hot entries",
      c.hot.size,
      "hotBytes MB",
      Math.round(c.hotBytes / 1e6),
      "metas",
      c.metas.length,
      "sources",
      rig.audio.sources.length,
    );
    // Play it out so the lazy queue is exercised end to end.
    for (let i = 0; i < 2000 && rig.controller.state.phase !== "done"; i++) {
      rig.finishPlayback();
      await new Promise((r) => setTimeout(r, 4));
    }
    clearInterval(timer);
    const n = rig.controller.state.chunkIndex;
    expect(rig.controller.state.phase).toBe("done");
    expect(store.count).toBe(n);
    expect(rig.controller.state.stats!.audioSeconds).toBeGreaterThan(
      2.5 * 3600,
    );
    expect(rig.audio.sources.length).toBe(n);
    expect(rig.controller.state.genDone).toBeGreaterThanOrEqual(
      text.trimEnd().length - 1,
    );
    // ~470 MB of audio went through; far less than that was ever held in memory at once.
    console.log(
      `chunks ${n}, audio ${Math.round(rig.controller.state.stats!.audioSeconds / 60)} min, peak extra ArrayBuffer MB ${Math.round(peak / 1e6)}`,
    );
    expect(peak).toBeLessThan(150e6);
  }, 300_000);
});
