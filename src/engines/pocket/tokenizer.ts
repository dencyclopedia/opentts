// SentencePiece unigram tokenizer for Pocket TTS (tokenizer.model: identity normalizer, dummy
// prefix, byte fallback, 4000 pieces). Reads the model's protobuf directly; no dependency.
// Checked against the sentencepiece Python package in tests/unit/pocket.test.ts.

interface Piece {
  text: string;
  score: number;
  type: number;
}

const NORMAL = 1;
const UNKNOWN = 2;
const BYTE = 6;

function readVarint(b: Uint8Array, p: number): [number, number] {
  let r = 0;
  let shift = 0;
  for (;;) {
    const x = b[p++]!;
    r += (x & 0x7f) * 2 ** shift;
    if (!(x & 0x80)) return [r, p];
    shift += 7;
  }
}

/** Walk the fields of one protobuf message: [fieldNumber, wireType, valueStart, valueEnd]. */
function* fields(
  b: Uint8Array,
  start = 0,
  end = b.length,
): Generator<[number, number, number, number]> {
  let p = start;
  while (p < end) {
    let tag: number;
    [tag, p] = readVarint(b, p);
    const field = tag >>> 3;
    const wire = tag & 7;
    if (wire === 0) {
      const [, q] = readVarint(b, p);
      yield [field, wire, p, q];
      p = q;
    } else if (wire === 1) {
      yield [field, wire, p, p + 8];
      p += 8;
    } else if (wire === 5) {
      yield [field, wire, p, p + 4];
      p += 4;
    } else if (wire === 2) {
      const [len, q] = readVarint(b, p);
      yield [field, wire, q, q + len];
      p = q + len;
    } else throw new Error(`Unsupported protobuf wire type ${wire}`);
  }
}

export class SentencePieceUnigram {
  private readonly pieces: Piece[] = [];
  private readonly index = new Map<string, number>();
  private readonly byteId = new Array<number>(256).fill(-1);
  private readonly unkId: number;
  private readonly unkScore: number;
  private readonly maxLen: number;
  private readonly addDummyPrefix: boolean;

  constructor(model: Uint8Array) {
    const dec = new TextDecoder();
    let dummy = true;
    for (const [f, , a, e] of fields(model)) {
      if (f === 1) {
        let text = "";
        let score = 0;
        let type = NORMAL;
        for (const [pf, pw, pa, pe] of fields(model, a, e)) {
          if (pf === 1) text = dec.decode(model.subarray(pa, pe));
          else if (pf === 2 && pw === 5)
            score = new DataView(
              model.buffer,
              model.byteOffset + pa,
              4,
            ).getFloat32(0, true);
          else if (pf === 3) type = readVarint(model, pa)[0];
        }
        this.pieces.push({ text, score, type });
      } else if (f === 3) {
        for (const [nf, , na] of fields(model, a, e))
          if (nf === 3) dummy = readVarint(model, na)[0] !== 0;
      }
    }
    this.addDummyPrefix = dummy;
    let minScore = Infinity;
    let unk = 0;
    let maxLen = 1;
    this.pieces.forEach((p, i) => {
      if (p.type === UNKNOWN) unk = i;
      else if (p.type === BYTE) {
        const m = /^<0x([0-9A-F]{2})>$/.exec(p.text);
        if (m) this.byteId[parseInt(m[1]!, 16)] = i;
      } else if (p.type === NORMAL) {
        this.index.set(p.text, i);
        minScore = Math.min(minScore, p.score);
        maxLen = Math.max(maxLen, [...p.text].length);
      }
    });
    this.unkId = unk;
    this.unkScore = minScore - 10;
    this.maxLen = maxLen;
  }

  get size(): number {
    return this.pieces.length;
  }

  /** Token ids for `text`, the same as sentencepiece's encode(text). */
  encode(text: string): number[] {
    if (text === "") return []; // sentencepiece adds no dummy prefix to nothing
    const norm = (this.addDummyPrefix ? " " + text : text).replace(/ /g, "▁");
    const chars = [...norm];
    const n = chars.length;
    const best = new Float64Array(n + 1).fill(-Infinity);
    const from = new Int32Array(n + 1).fill(-1);
    const id = new Int32Array(n + 1).fill(-1);
    best[0] = 0;
    for (let i = 0; i < n; i++) {
      if (best[i] === -Infinity) continue;
      let s = "";
      let found1 = false;
      for (let j = i; j < Math.min(n, i + this.maxLen); j++) {
        s += chars[j];
        const pid = this.index.get(s);
        if (pid === undefined) continue;
        if (j === i) found1 = true;
        const score = best[i]! + this.pieces[pid]!.score;
        if (score > best[j + 1]!) {
          best[j + 1] = score;
          from[j + 1] = i;
          id[j + 1] = pid;
        }
      }
      if (!found1) {
        const score = best[i]! + this.unkScore;
        if (score > best[i + 1]!) {
          best[i + 1] = score;
          from[i + 1] = i;
          id[i + 1] = this.unkId;
        }
      }
    }
    const out: number[] = [];
    for (let p = n; p > 0; p = from[p]!) {
      const pid = id[p]!;
      if (pid === this.unkId) {
        const bytes = new TextEncoder().encode(chars[from[p]!]!);
        for (let k = bytes.length - 1; k >= 0; k--) {
          const b = this.byteId[bytes[k]!]!;
          out.push(b >= 0 ? b : this.unkId);
        }
      } else out.push(pid);
    }
    return out.reverse();
  }
}
