// MP3 export via LAME compiled to WASM (wasm-media-encoders: MIT wrapper, LAME is LGPL; both are
// GPL-3.0 compatible). Chosen over @mediabunny/mp3-encoder because it needs no peer library and
// ships one inline ~177 KB (base64) module. It is imported lazily: never in the initial bundle.
import { resample } from "./wav.ts";

const MP3_RATES = [
  8000, 11025, 12000, 16000, 22050, 24000, 32000, 44100, 48000,
] as const;

export interface Mp3Options {
  /** LAME VBR quality 0 (best) to 9; default 2 (about 190 kbps for music, much less for speech). */
  vbrQuality?: number;
}

function supportedRate(rate: number): number {
  return (MP3_RATES as readonly number[]).includes(rate) ? rate : 44100;
}

/** Bitrates in kbps by index: MPEG-1 layer III, then MPEG-2 and 2.5 layer III. */
const KBPS_1 = [
  0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320,
];
const KBPS_2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160];
/** Sample rates of MPEG-1 by index; MPEG-2 halves them, MPEG-2.5 quarters them. */
const RATES = [44100, 48000, 32000];
/** Every rate gives a 64 kbps frame of at least 192 bytes, enough for the whole Xing block. */
const HEADER_KBPS = 64;

/**
 * Finds where each frame starts, whatever way the bytes are split, so the finished file can carry a
 * Xing header. The encoder writes none, and a variable-bitrate MP3 without one shows a wrong
 * length, seeks badly, and is cut short by some players.
 */
class FrameIndex {
  private readonly starts: number[] = [];
  private readonly head = new Uint8Array(4);
  private got = 0;
  private next = 0;
  private bytes = 0;

  add(chunk: Uint8Array): void {
    const base = this.bytes;
    this.bytes += chunk.length;
    while (this.next + this.got < this.bytes) {
      this.head[this.got] = chunk[this.next + this.got - base]!;
      if (++this.got < 4) continue;
      this.starts.push(this.next);
      this.next += frameBytes(this.head);
      this.got = 0;
    }
  }

  /** The Xing frame to put in front of the file: frame count, byte count, 100-point seek table. */
  xing(): Uint8Array {
    const n = this.starts.length;
    if (!n) return new Uint8Array(0);
    const mpeg1 = this.head[1]! >> 3 === 0x1f;
    const h = this.head.slice();
    const index = (mpeg1 ? KBPS_1 : KBPS_2).indexOf(HEADER_KBPS);
    h[1]! |= 1; // no checksum
    h[2] = (index << 4) | (h[2]! & 0x0c); // same sample rate, no padding
    const out = new Uint8Array(frameBytes(h));
    out.set(h);
    const at = 4 + (mpeg1 ? 17 : 9); // after the (empty) mono side information
    out.set(new TextEncoder().encode("Xing"), at);
    const v = new DataView(out.buffer);
    const total = this.bytes + out.length;
    v.setUint32(at + 4, 0b111); // frames, bytes and seek table are present
    v.setUint32(at + 8, n);
    v.setUint32(at + 12, total);
    for (let i = 0; i < 100; i++) {
      const start = this.starts[Math.floor((i * n) / 100)]! + out.length;
      out[at + 16 + i] = Math.min(255, Math.floor((start * 256) / total));
    }
    return out;
  }
}

/** Length of the layer III frame a 4-byte header starts. */
function frameBytes(h: Uint8Array): number {
  const version = (h[1]! >> 3) & 3; // 3: MPEG-1, 2: MPEG-2, 0: MPEG-2.5
  const kbps = (version === 3 ? KBPS_1 : KBPS_2)[h[2]! >> 4];
  const base = RATES[(h[2]! >> 2) & 3];
  if (h[0] !== 0xff || (h[1]! & 0xe6) !== 0xe2 || !kbps || !base)
    throw new Error("Unexpected data in the MP3 stream");
  const rate = base / (version === 3 ? 1 : version === 2 ? 2 : 4);
  const padding = (h[2]! >> 1) & 1;
  return (
    Math.floor(((version === 3 ? 144 : 72) * kbps * 1000) / rate) + padding
  );
}

export interface Mp3Stream {
  /** Sample rate the encoder runs at (a rate MP3 supports). */
  readonly rate: number;
  /** Feed audio at `rate`; returns the bytes produced so far (a copy). */
  encode(audio: Float32Array): Uint8Array;
  finish(): Uint8Array;
  /** After finish(): the header frame that goes in front of everything else in the file. */
  header(): Uint8Array;
}

/** An MP3 encoder fed piece by piece, so a long text never needs its whole audio in memory. */
export async function createMp3Stream(
  sampleRate: number,
  opts: Mp3Options = {},
): Promise<Mp3Stream> {
  const { createMp3Encoder } = await import("wasm-media-encoders");
  const rate = supportedRate(sampleRate);
  const encoder = await createMp3Encoder();
  encoder.configure({
    sampleRate: rate,
    channels: 1,
    vbrQuality: opts.vbrQuality ?? 2,
  });
  const frames = new FrameIndex();
  const take = (bytes: Uint8Array) => {
    const copy = bytes.slice(); // the output buffer belongs to the encoder
    frames.add(copy);
    return copy;
  };
  return {
    rate,
    encode: (audio) => take(encoder.encode([audio])),
    finish: () => take(encoder.finalize()),
    header: () => frames.xing(),
  };
}

/** Encode mono audio to an MP3 file. */
export async function encodeMp3(
  audio: Float32Array,
  sampleRate: number,
  opts: Mp3Options = {},
): Promise<Uint8Array> {
  const stream = await createMp3Stream(sampleRate, opts);
  const { rate } = stream;
  const pcm = resample(audio, sampleRate, rate);
  const parts: Uint8Array[] = [];
  const STEP = rate * 10; // feed 10 s at a time
  for (let i = 0; i < pcm.length; i += STEP)
    parts.push(stream.encode(pcm.subarray(i, i + STEP)));
  parts.push(stream.finish());
  parts.unshift(stream.header());

  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let pos = 0;
  for (const p of parts) {
    out.set(p, pos);
    pos += p.length;
  }
  return out;
}
