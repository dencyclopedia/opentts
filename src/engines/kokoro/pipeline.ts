// Kokoro inference: one ONNX model call per piece of text (ids, a 256-value style vector picked by
// length from the voice file, and a speed), returning 24 kHz audio.
export interface TensorLike {
  readonly data: ArrayLike<number | bigint>;
  readonly dims: readonly number[];
}
export interface SessionLike {
  run(feeds: Record<string, TensorLike>): Promise<Record<string, TensorLike>>;
}
export interface OrtLike {
  Tensor: new (
    type: "float32" | "int64",
    data: Float32Array | BigInt64Array,
    dims: number[],
  ) => TensorLike;
}

export const KOKORO_SAMPLE_RATE = 24000;
const STYLE_DIM = 256;
const MAX_STYLES = 510;

/** The 256-value style for a sequence of `tokenCount` ids (including both pad ids). */
export function pickStyle(
  voice: Float32Array,
  tokenCount: number,
): Float32Array {
  const n = Math.min(Math.max(tokenCount - 2, 0), MAX_STYLES - 1);
  return voice.slice(n * STYLE_DIM, n * STYLE_DIM + STYLE_DIM);
}

export async function runKokoro(
  ort: OrtLike,
  session: SessionLike,
  ids: number[],
  voice: Float32Array,
  speed: number,
): Promise<Float32Array> {
  const out = await session.run({
    input_ids: new ort.Tensor(
      "int64",
      BigInt64Array.from(ids, (x) => BigInt(x)),
      [1, ids.length],
    ),
    style: new ort.Tensor("float32", pickStyle(voice, ids.length), [
      1,
      STYLE_DIM,
    ]),
    speed: new ort.Tensor("float32", Float32Array.of(speed), [1]),
  });
  return Float32Array.from(out["waveform"]!.data as Float32Array);
}
