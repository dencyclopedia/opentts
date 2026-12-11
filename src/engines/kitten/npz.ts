// Minimal reader for the voice packs: a .npz is a zip of .npy arrays, stored without compression.
// Returns each array's float32 data and shape.
export interface NpyArray {
  data: Float32Array;
  shape: number[];
}

const u16 = (v: DataView, o: number) => v.getUint16(o, true);
const u32 = (v: DataView, o: number) => v.getUint32(o, true);

export function parseNpy(bytes: Uint8Array): NpyArray {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (
    bytes[0] !== 0x93 ||
    String.fromCharCode(...bytes.subarray(1, 6)) !== "NUMPY"
  )
    throw new Error("Not a .npy array");
  const major = bytes[6]!;
  const hlen = major === 1 ? u16(v, 8) : u32(v, 8);
  const start = major === 1 ? 10 : 12;
  const header = new TextDecoder().decode(bytes.subarray(start, start + hlen));
  if (!header.includes("'<f4'"))
    throw new Error("Only little-endian float32 arrays are supported");
  const shape = /'shape':\s*\(([^)]*)\)/
    .exec(header)![1]!
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .map(Number);
  const off = bytes.byteOffset + start + hlen;
  const count = shape.reduce((a, b) => a * b, 1);
  return {
    data: new Float32Array(bytes.buffer.slice(off, off + count * 4)),
    shape,
  };
}

/** Read every entry of a stored (uncompressed) zip, keyed by name without the `.npy` suffix. */
export function parseNpz(buffer: ArrayBuffer): Record<string, NpyArray> {
  const bytes = new Uint8Array(buffer);
  const v = new DataView(buffer);
  let eocd = bytes.length - 22;
  while (eocd >= 0 && u32(v, eocd) !== 0x06054b50) eocd--;
  if (eocd < 0) throw new Error("Not a zip file");
  const count = u16(v, eocd + 10);
  let p = u32(v, eocd + 16);
  const out: Record<string, NpyArray> = {};
  for (let i = 0; i < count; i++) {
    if (u32(v, p) !== 0x02014b50) throw new Error("Bad zip directory");
    const method = u16(v, p + 10);
    const size = u32(v, p + 20);
    const nameLen = u16(v, p + 28);
    const extraLen = u16(v, p + 30);
    const commentLen = u16(v, p + 32);
    const local = u32(v, p + 42);
    const name = new TextDecoder().decode(
      bytes.subarray(p + 46, p + 46 + nameLen),
    );
    if (method !== 0)
      throw new Error("Compressed voice packs are not supported");
    const dataStart = local + 30 + u16(v, local + 26) + u16(v, local + 28);
    out[name.replace(/\.npy$/, "")] = parseNpy(
      bytes.subarray(dataStart, dataStart + size),
    );
    p += 46 + nameLen + extraLen + commentLen;
  }
  return out;
}
