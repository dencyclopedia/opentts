// Model files larger than 25 MiB ship in numbered parts (`model.onnx.1`, `.2`, …): the site's static
// assets may not be larger. See scripts/quantize-weights.py.

/** The manifest entries of a file: itself, or its numbered parts in order. */
export function partsOf(
  files: readonly { file: string }[],
  file: string,
): string[] {
  const parts = files
    .map((f) => f.file)
    .filter(
      (f) => f.startsWith(`${file}.`) && /^\.\d+$/.test(f.slice(file.length)),
    );
  return parts.length ? parts : [file];
}

/** Join the parts of a file. */
export function joinParts(parts: ArrayBuffer[]): Uint8Array {
  if (parts.length === 1) return new Uint8Array(parts[0]!);
  const out = new Uint8Array(parts.reduce((n, p) => n + p.byteLength, 0));
  let at = 0;
  for (const p of parts) {
    out.set(new Uint8Array(p), at);
    at += p.byteLength;
  }
  return out;
}
