// Pocket TTS inference with ONNX Runtime (int8 export of the 6-layer English model). Follows the
// official generation loop: the voice state fills the transformer's key/value cache, the text is
// embedded and appended, then one latent frame at a time is sampled with a one-step flow and
// decoded by the Mimi decoder. The runtime is injected so the maths can be tested without a browser.
import type { Tensor as StoredTensor } from "./safetensors";
import { POCKET_EMB_MEAN, POCKET_EMB_STD } from "./manifest";

export interface TensorLike {
  readonly data: ArrayLike<number | bigint>;
  readonly dims: readonly number[];
}
export interface SessionLike {
  run(feeds: Record<string, TensorLike>): Promise<Record<string, TensorLike>>;
}
export type TensorData = Float32Array | BigInt64Array | Uint8Array;
export interface OrtLike {
  Tensor: new (
    type: "float32" | "int64" | "bool",
    data: TensorData,
    dims: number[],
  ) => TensorLike;
}

export interface StateSpec {
  dtype: "float32" | "int64" | "bool";
  fill: "nan" | "empty" | "zeros" | "ones";
  input_name: string;
  output_name: string;
  key: string;
  module: string;
  shape: number[];
}
export interface Bundle {
  remove_semicolons?: boolean;
  flow_lm_state_manifest: StateSpec[];
  mimi_state_manifest: StateSpec[];
  latent_dim: number;
  conditioning_dim: number;
  sample_rate: number;
  samples_per_frame: number;
  frame_rate: number;
}

export interface Sessions {
  textConditioner: SessionLike;
  main: SessionLike;
  flow: SessionLike;
  decoder: SessionLike;
}

/** Sampling defaults from the model's own config (english_2026-04). */
export const DEFAULTS = {
  temperature: 0.3,
  eosThreshold: -4,
  minFramesBeforeEos: 6,
  tokensPerSecond: 3,
  paddingSeconds: 2,
};

const count = (shape: readonly number[]) => shape.reduce((a, b) => a * b, 1);

function blank(spec: StateSpec): TensorData {
  const n = count(spec.shape);
  if (spec.dtype === "float32") {
    const a = new Float32Array(n);
    if (spec.fill === "nan") a.fill(NaN);
    else if (spec.fill === "ones") a.fill(1);
    return a;
  }
  if (spec.dtype === "int64") {
    const a = new BigInt64Array(n);
    if (spec.fill === "ones") a.fill(1n);
    return a;
  }
  const a = new Uint8Array(n);
  if (spec.fill === "ones") a.fill(1);
  return a;
}

/** The decoder's starting state: every tensor filled as the bundle says. */
export function freshState(
  ort: OrtLike,
  specs: StateSpec[],
): Record<string, TensorLike> {
  const out: Record<string, TensorLike> = {};
  for (const s of specs)
    out[s.input_name] = new ort.Tensor(s.dtype, blank(s), s.shape);
  return out;
}

/** A voice: for each layer, the cached keys and values it contributes and its step count. */
export interface VoiceState {
  /** Key/value cache of the prompt, per cache input name, with its length in positions. */
  caches: Map<string, { data: Float32Array; positions: number }>;
  /** Step (position) per step input name. */
  steps: Map<string, bigint>;
}

export function voiceState(
  specs: StateSpec[],
  stored: Record<string, StoredTensor>,
): VoiceState {
  const caches = new Map<string, { data: Float32Array; positions: number }>();
  const steps = new Map<string, bigint>();
  for (const s of specs) {
    if (s.key === "cache") {
      const t = stored[`${s.module}/cache`];
      if (!t || t.dtype !== "F32")
        throw new Error(`Voice state has no cache for ${s.module}`);
      caches.set(s.input_name, {
        data: t.data as Float32Array,
        positions: t.shape[2]!,
      });
    } else if (s.key === "step") {
      const t = stored[`${s.module}/offset`];
      if (!t || t.dtype !== "I64")
        throw new Error(`Voice state has no offset for ${s.module}`);
      steps.set(s.input_name, (t.data as BigInt64Array)[0]!);
    }
  }
  return { caches, steps };
}

/** A transformer state for one chunk: blank, then the voice written into the cache. */
export function stateWithVoice(
  ort: OrtLike,
  specs: StateSpec[],
  voice: VoiceState,
): Record<string, TensorLike> {
  const state: Record<string, TensorLike> = {};
  for (const s of specs) {
    const data = blank(s);
    const cache = voice.caches.get(s.input_name);
    if (cache && s.key === "cache") {
      // Layout [2, 1, positions, heads, head_dim]: keys then values, each `positions` long.
      const [two, , total, heads, dim] = s.shape as [
        number,
        number,
        number,
        number,
        number,
      ];
      const row = heads * dim;
      for (let k = 0; k < two; k++)
        (data as Float32Array).set(
          cache.data.subarray(
            k * cache.positions * row,
            (k + 1) * cache.positions * row,
          ),
          k * total * row,
        );
    }
    const step = voice.steps.get(s.input_name);
    if (step !== undefined && s.key === "step")
      (data as BigInt64Array)[0] = step;
    state[s.input_name] = new ort.Tensor(s.dtype, data, s.shape);
  }
  return state;
}

/** Float32 data of a .npy file (version 1 or 2, little-endian float32, C order). */
export function readNpyFloat32(buf: ArrayBuffer): Float32Array {
  const v = new DataView(buf);
  const major = v.getUint8(6);
  const headerLen = major === 1 ? v.getUint16(8, true) : v.getUint32(8, true);
  const start = (major === 1 ? 10 : 12) + headerLen;
  return new Float32Array(buf.slice(start));
}

/**
 * Build a voice from its audio embedding (frames x 1024): run the transformer once over the
 * language's start-of-voice vector followed by the embedding, and keep the cache it fills.
 * This is how the official code conditions on an audio prompt; it works with any language's model.
 */
export async function voiceFromEmbedding(
  ort: OrtLike,
  sessions: Sessions,
  bundle: Bundle,
  bos: Float32Array,
  embedding: Float32Array,
): Promise<VoiceState> {
  const specs = bundle.flow_lm_state_manifest;
  const cdim = bundle.conditioning_dim;
  const prompt = new Float32Array(bos.length + embedding.length);
  prompt.set(bos, 0);
  prompt.set(embedding, bos.length);
  const out = await sessions.main.run({
    sequence: new ort.Tensor("float32", new Float32Array(0), [
      1,
      0,
      bundle.latent_dim,
    ]),
    text_embeddings: new ort.Tensor("float32", prompt, [
      1,
      prompt.length / cdim,
      cdim,
    ]),
    ...stateWithVoice(ort, specs, { caches: new Map(), steps: new Map() }),
  });
  const caches = new Map<string, { data: Float32Array; positions: number }>();
  const steps = new Map<string, bigint>();
  for (const s of specs) {
    const t = out[s.output_name]!;
    if (s.key === "step") {
      steps.set(s.input_name, BigInt((t.data as BigInt64Array)[0]!));
    }
  }
  for (const s of specs) {
    if (s.key !== "cache") continue;
    const t = out[s.output_name]!;
    const [two, , total, heads, dim] = s.shape as [
      number,
      number,
      number,
      number,
      number,
    ];
    const row = heads * dim;
    // The cache's own step input is the next spec of the same module.
    const stepSpec = specs.find(
      (x) => x.module === s.module && x.key === "step",
    );
    const n = Number(steps.get(stepSpec!.input_name) ?? 0);
    const data = new Float32Array(two * n * row);
    const all = t.data as Float32Array;
    for (let k = 0; k < two; k++)
      data.set(
        all.subarray(k * total * row, k * total * row + n * row),
        k * n * row,
      );
    caches.set(s.input_name, { data, positions: n });
  }
  return { caches, steps };
}

/** Standard normal noise from a uniform source (Box-Muller). */
export function gaussian(rand: () => number): number {
  const u1 = Math.max(rand(), 1e-12);
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * rand());
}

export interface GenerateOptions {
  temperature?: number;
  /** Latent statistics of the language model; English when omitted. */
  stats?: { mean: number[]; std: number[] };
  rand?: () => number;
  signal?: AbortSignal;
  /** Called with each decoded audio frame (1920 samples at 24 kHz). */
  onFrame?: (audio: Float32Array) => void;
}

/** Text the model was trained on: capital first letter, a closing full stop, curly quotes straightened. */
export function prepareText(text: string): {
  text: string;
  extraFrames: number;
} {
  let t = text
    .trim()
    .replace(/[‘’]/g, "'")
    .replace(/[\r\n]+/g, " ")
    .replace(/ {2,}/g, " ");
  if (!t) throw new Error("Text prompt cannot be empty");
  const words = t.split(/\s+/).length;
  t = t[0]!.toUpperCase() + t.slice(1);
  if (!/[.!?…]["'”)\]]*$/.test(t)) t += ".";
  return { text: t, extraFrames: (words <= 4 ? 3 : 1) + 2 };
}

/**
 * Speak one short piece of text (up to about 50 tokens) in a voice. Returns the audio at 24 kHz.
 * `encode` turns text into SentencePiece ids.
 */
export async function generate(
  ort: OrtLike,
  sessions: Sessions,
  bundle: Bundle,
  voice: VoiceState,
  encode: (text: string) => number[],
  rawText: string,
  opts: GenerateOptions = {},
): Promise<Float32Array> {
  const { text, extraFrames } = prepareText(rawText);
  const rand = opts.rand ?? Math.random;
  const temperature = opts.temperature ?? DEFAULTS.temperature;
  const std = Math.sqrt(temperature);
  const ids = encode(text);
  const ldim = bundle.latent_dim;
  const cdim = bundle.conditioning_dim;

  const embeds = (
    await sessions.textConditioner.run({
      token_ids: new ort.Tensor(
        "int64",
        BigInt64Array.from(ids, (x) => BigInt(x)),
        [1, ids.length],
      ),
    })
  )["embeddings"]!;

  const specs = bundle.flow_lm_state_manifest;
  let state = stateWithVoice(ort, specs, voice);
  const step = async (sequence: TensorLike, text_embeddings: TensorLike) => {
    const out = await sessions.main.run({
      sequence,
      text_embeddings,
      ...state,
    });
    state = {};
    for (const s of specs) state[s.input_name] = out[s.output_name]!;
    return out;
  };

  // The prompt text fills the cache; nothing is sampled yet.
  const noLatent = new ort.Tensor("float32", new Float32Array(0), [1, 0, ldim]);
  const noText = new ort.Tensor("float32", new Float32Array(0), [1, 0, cdim]);
  await step(noLatent, embeds);

  const maxFrames = Math.ceil(
    (ids.length / DEFAULTS.tokensPerSecond + DEFAULTS.paddingSeconds) *
      bundle.frame_rate,
  );
  const mean = opts.stats?.mean ?? POCKET_EMB_MEAN;
  const sd = opts.stats?.std ?? POCKET_EMB_STD;
  let decoderState = freshState(ort, bundle.mimi_state_manifest);
  const decoderSpecs = bundle.mimi_state_manifest;
  const frames: Float32Array[] = [];

  let latent = new Float32Array(ldim).fill(NaN); // NaN marks the start
  let eosAt = -1;
  for (let i = 0; i < maxFrames; i++) {
    if (opts.signal?.aborted) break;
    const out = await step(
      new ort.Tensor("float32", latent, [1, 1, ldim]),
      noText,
    );
    const eos = Number((out["eos_logit"]!.data as Float32Array)[0]);
    if (
      eosAt < 0 &&
      eos > DEFAULTS.eosThreshold &&
      i >= DEFAULTS.minFramesBeforeEos
    )
      eosAt = i;
    if (eosAt >= 0 && i >= eosAt + extraFrames) break;

    const x = new Float32Array(ldim);
    for (let k = 0; k < ldim; k++) x[k] = gaussian(rand) * std;
    const flow = (
      await sessions.flow.run({
        c: out["conditioning"]!,
        s: new ort.Tensor("float32", new Float32Array([0]), [1, 1]),
        t: new ort.Tensor("float32", new Float32Array([1]), [1, 1]),
        x: new ort.Tensor("float32", x, [1, ldim]),
      })
    )["flow_dir"]!.data as Float32Array;
    latent = new Float32Array(ldim);
    for (let k = 0; k < ldim; k++) latent[k] = x[k]! + flow[k]!;

    const scaled = new Float32Array(ldim);
    for (let k = 0; k < ldim; k++) scaled[k] = latent[k]! * sd[k]! + mean[k]!;
    const dec = await sessions.decoder.run({
      latent: new ort.Tensor("float32", scaled, [1, 1, ldim]),
      ...decoderState,
    });
    decoderState = {};
    for (const s of decoderSpecs)
      decoderState[s.input_name] = dec[s.output_name]!;
    const audio = Float32Array.from(dec["audio_frame"]!.data as Float32Array);
    frames.push(audio);
    opts.onFrame?.(audio);
  }

  const total = frames.reduce((n, f) => n + f.length, 0);
  const pcm = new Float32Array(total);
  let at = 0;
  for (const f of frames) {
    pcm.set(f, at);
    at += f.length;
  }
  // A fresh decoder starts with a small step: fade the first 5 ms in, as the reference does.
  const fade = Math.min(pcm.length, Math.round(bundle.sample_rate / 200));
  for (let i = 0; i < fade; i++) pcm[i] = pcm[i]! * (i / fade);
  return pcm;
}
