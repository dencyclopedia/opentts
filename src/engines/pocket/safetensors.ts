// Minimal safetensors reader: the header is JSON, the data follows. Only the dtypes Pocket TTS
// voice states use (F32 and I64) are supported.
export interface Tensor {
  dtype: "F32" | "I64";
  shape: number[];
  data: Float32Array | BigInt64Array;
}

export function readSafetensors(buf: ArrayBuffer): Record<string, Tensor> {
  const view = new DataView(buf);
  const headerLen = Number(view.getBigUint64(0, true));
  const header = JSON.parse(
    new TextDecoder().decode(new Uint8Array(buf, 8, headerLen)),
  ) as Record<
    string,
    { dtype: string; shape: number[]; data_offsets: [number, number] }
  >;
  const base = 8 + headerLen;
  const out: Record<string, Tensor> = {};
  for (const [name, t] of Object.entries(header)) {
    if (name === "__metadata__") continue;
    const [a, b] = t.data_offsets;
    // Copy so the array is aligned whatever the header length is.
    const bytes = buf.slice(base + a, base + b);
    if (t.dtype === "F32")
      out[name] = {
        dtype: "F32",
        shape: t.shape,
        data: new Float32Array(bytes),
      };
    else if (t.dtype === "I64")
      out[name] = {
        dtype: "I64",
        shape: t.shape,
        data: new BigInt64Array(bytes),
      };
    else throw new Error(`Unsupported safetensors dtype ${t.dtype}`);
  }
  return out;
}
