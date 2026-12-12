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

export interface Mp3Stream {
  /** Sample rate the encoder runs at (a rate MP3 supports). */
  readonly rate: number;
  /** Feed audio at `rate`; returns the bytes produced so far (a copy). */
  encode(audio: Float32Array): Uint8Array;
  finish(): Uint8Array;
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
  return {
    rate,
    encode: (audio) => encoder.encode([audio]).slice(),
    finish: () => encoder.finalize().slice(),
  };
}

/** Encode mono audio to an MP3 file. */
export async function encodeMp3(
  audio: Float32Array,
  sampleRate: number,
  opts: Mp3Options = {},
): Promise<Uint8Array> {
  const { createMp3Encoder } = await import("wasm-media-encoders");
  const rate = supportedRate(sampleRate);
  const pcm = resample(audio, sampleRate, rate);
  const encoder = await createMp3Encoder();
  encoder.configure({
    sampleRate: rate,
    channels: 1,
    vbrQuality: opts.vbrQuality ?? 2,
  });

  const parts: Uint8Array[] = [];
  const STEP = rate * 10; // feed 10 s at a time
  for (let i = 0; i < pcm.length; i += STEP) {
    parts.push(encoder.encode([pcm.subarray(i, i + STEP)]).slice()); // output is owned by the encoder: copy
  }
  parts.push(encoder.finalize().slice());

  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let pos = 0;
  for (const p of parts) {
    out.set(p, pos);
    pos += p.length;
  }
  return out;
}
