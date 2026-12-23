// Export a generated run without ever holding all of its audio in memory: chunks are read back from
// the store one at a time and appended to a Blob (the browser keeps large Blobs on disk).
// WAV: the header size is known up front. MP3: a streaming encoder is fed chunk by chunk.
import type { AudioStore, ChunkMeta } from "./chunk-store";
import { resample, wavHeader } from "./wav";
import type { Mp3Stream } from "./mp3";

export interface ExportOptions {
  format: "mp3" | "wav";
  store: AudioStore;
  metas: readonly ChunkMeta[];
  /** Silence between chunks. */
  gapMs: number;
  /** Chunks still in memory (not yet read back from the store), by index. */
  hot?: ReadonlyMap<number, Int16Array>;
  createMp3(rate: number): Promise<Mp3Stream>;
  onProgress?(done: number, total: number): void;
  signal?: AbortSignal;
}

const int16ToFloat = (pcm: Int16Array): Float32Array => {
  const out = new Float32Array(pcm.length);
  for (let i = 0; i < pcm.length; i++) out[i] = pcm[i]! / 0x8000;
  return out;
};
const floatToInt16 = (audio: Float32Array): Int16Array => {
  const out = new Int16Array(audio.length);
  for (let i = 0; i < audio.length; i++) {
    const s = Math.max(-1, Math.min(1, audio[i]!));
    out[i] = s < 0 ? Math.round(s * 0x8000) : Math.round(s * 0x7fff);
  }
  return out;
};
const yieldToBrowser = () => new Promise<void>((r) => setTimeout(r, 0));

/** The chunk's samples at `rate` (resampled only when the engine changed rate mid-run). */
async function readAt(
  o: ExportOptions,
  i: number,
  rate: number,
): Promise<Int16Array> {
  const m = o.metas[i]!;
  const pcm = o.hot?.get(i) ?? (await o.store.get(i));
  if (!pcm) throw new Error(`Audio chunk ${i + 1} is missing from the store`);
  if (m.sampleRate === rate) return pcm;
  return floatToInt16(resample(int16ToFloat(pcm), m.sampleRate, rate));
}

export async function exportAudio(o: ExportOptions): Promise<Blob> {
  const n = o.metas.length;
  if (n === 0) throw new Error("Nothing to export");
  const rate = o.metas[0]!.sampleRate;
  const gap = Math.round((o.gapMs / 1000) * rate);
  const parts: BlobPart[] = [];

  if (o.format === "wav") {
    let samples = 0;
    for (let i = 0; i < n; i++)
      samples +=
        Math.round((o.metas[i]!.samples * rate) / o.metas[i]!.sampleRate) +
        (i > 0 ? gap : 0);
    parts.push(wavHeader(samples, rate) as BlobPart);
    for (let i = 0; i < n; i++) {
      if (o.signal?.aborted) throw new Error("cancelled");
      if (i > 0 && gap > 0) parts.push(new Int16Array(gap) as BlobPart);
      parts.push((await readAt(o, i, rate)) as BlobPart);
      o.onProgress?.(i + 1, n);
      if (i % 16 === 15) await yieldToBrowser();
    }
    return new Blob(parts, { type: "audio/wav" });
  }

  const enc = await o.createMp3(rate);
  const silence = new Float32Array(Math.round((o.gapMs / 1000) * enc.rate));
  for (let i = 0; i < n; i++) {
    if (o.signal?.aborted) throw new Error("cancelled");
    if (i > 0 && silence.length > 0)
      parts.push(enc.encode(silence) as BlobPart);
    const pcm = await readAt(o, i, enc.rate);
    parts.push(enc.encode(int16ToFloat(pcm)) as BlobPart);
    o.onProgress?.(i + 1, n);
    await yieldToBrowser();
  }
  parts.push(enc.finish() as BlobPart);
  parts.unshift(enc.header() as BlobPart); // known only once every frame is written
  return new Blob(parts, { type: "audio/mpeg" });
}
