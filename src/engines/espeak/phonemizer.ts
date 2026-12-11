// eSpeak NG phonemizer: our own WebAssembly build (vendor/espeak, GPL-3.0-or-later) with the
// English, German, Spanish, French, Hindi, Italian, Portuguese and Russian dictionaries. The wasm
// module and each dictionary are fetched from our storage, checked by size and SHA-256, and kept in
// the Cache Storage like model files. Text is phonemized in this worker and goes nowhere else.
import { ModelStore } from "../../core/storage";
import { ESPEAK_DICT, ESPEAK_FILES, type ManifestFile } from "./manifest";

/** The Emscripten module's surface that we use. */
export interface EspeakRuntime {
  FS: {
    mkdir(path: string): void;
    writeFile(path: string, data: Uint8Array): void;
  };
  HEAP16: Int16Array;
  ccall(
    name: string,
    returns: "number" | "string",
    args: string[],
    values: (string | number)[],
  ): number | string;
}
export type EspeakFactory = (options: {
  wasmBinary: ArrayBuffer;
}) => Promise<EspeakRuntime>;

export interface EspeakDeps {
  /** Where the files in the manifest live. */
  baseUrl: string;
  loadFactory(): Promise<EspeakFactory>;
  store?: ModelStore;
}

/** Voice names the library does not know by that name. */
const ALIAS: Record<string, string> = { "fr-fr": "fr", "en-gb": "en" };
const ROOT = "/espeak-ng-data";

const find = (file: string): ManifestFile => {
  const f = ESPEAK_FILES.find((x) => x.file === file);
  if (!f) throw new Error(`Unknown eSpeak file ${file}`);
  return f;
};

/** Unpack `base.pack`: u32 index length, JSON index [{path,size}], then the file bytes. */
export function unpack(
  pack: ArrayBuffer,
): { path: string; bytes: Uint8Array }[] {
  const view = new DataView(pack);
  const n = view.getUint32(0, true);
  const index = JSON.parse(
    new TextDecoder().decode(new Uint8Array(pack, 4, n)),
  ) as { path: string; size: number }[];
  let at = 4 + n;
  return index.map(({ path, size }) => {
    const bytes = new Uint8Array(pack, at, size);
    at += size;
    return { path, bytes };
  });
}

export type Phonemizer = (text: string, language: string) => Promise<string[]>;

export interface Espeak {
  phonemize: Phonemizer;
  /** Phonemes with clause punctuation kept, one string per sentence, as Piper voices expect. */
  phonemizeSentences: Phonemizer;
  /** Speak text with the language's voice; rate 80 to 450 words per minute, pitch 0 to 99. */
  synthesize(
    text: string,
    language: string,
    rate: number,
    pitch: number,
  ): Promise<{ pcm: Float32Array; sampleRate: number }>;
}

export async function createEspeakPhonemizer(
  deps: EspeakDeps,
  signal?: AbortSignal,
): Promise<Phonemizer> {
  return (await openEspeak(deps, signal)).phonemize;
}

export async function openEspeak(
  deps: EspeakDeps,
  signal?: AbortSignal,
): Promise<Espeak> {
  const store = deps.store ?? new ModelStore();
  const get = async (file: string) => {
    const m = find(file);
    return (
      await store.fetchModel(`${deps.baseUrl}/${file}`, {
        bytes: m.bytes,
        sha256: m.sha256,
        ...(signal ? { signal } : {}),
      })
    ).data;
  };

  const [wasm, pack, factory] = await Promise.all([
    get("espeak.wasm"),
    get("base.pack"),
    deps.loadFactory(),
  ]);
  const rt = await factory({ wasmBinary: wasm });
  const made = new Set<string>();
  const mkdirs = (path: string) => {
    const parts = path.split("/").slice(0, -1);
    let dir = ROOT;
    if (!made.has(dir)) {
      rt.FS.mkdir(dir);
      made.add(dir);
    }
    for (const p of parts) {
      dir += `/${p}`;
      if (!made.has(dir)) {
        rt.FS.mkdir(dir);
        made.add(dir);
      }
    }
  };
  for (const f of unpack(pack)) {
    mkdirs(f.path);
    rt.FS.writeFile(`${ROOT}/${f.path}`, f.bytes);
  }
  const sampleRate = rt.ccall("ph_init", "number", ["string"], ["/"]) as number;
  if (sampleRate < 0) throw new Error("eSpeak NG failed to start");

  const dicts = new Set<string>();
  let current = "";
  let queue: Promise<unknown> = Promise.resolve();

  const use = async (language: string) => {
    const voice = ALIAS[language] ?? language;
    const dict = ESPEAK_DICT[voice];
    if (!dict) throw new Error(`eSpeak language ${language} is not available`);
    if (!dicts.has(dict)) {
      rt.FS.writeFile(
        `${ROOT}/${dict}_dict`,
        new Uint8Array(await get(`${dict}_dict`)),
      );
      dicts.add(dict);
    }
    if (current !== voice) {
      if (rt.ccall("ph_voice", "number", ["string"], [voice]) !== 0)
        throw new Error(`eSpeak language ${language} could not be selected`);
      current = voice;
    }
  };

  const enqueue = <T>(job: () => Promise<T>): Promise<T> => {
    const run = queue.then(job);
    queue = run.catch(() => undefined);
    return run;
  };

  return {
    phonemize: (text, language) =>
      enqueue(async () => {
        await use(language);
        const out = rt.ccall("ph_text", "string", ["string"], [text]) as string;
        return out.split("\n").filter((s) => s.length > 0);
      }),
    phonemizeSentences: (text, language) =>
      enqueue(async () => {
        await use(language);
        const out = rt.ccall(
          "ph_text_p",
          "string",
          ["string"],
          [text],
        ) as string;
        return out.split("\n").filter((x) => x.trim().length > 0);
      }),
    synthesize: (text, language, rate, pitch) =>
      enqueue(async () => {
        await use(language);
        const n = rt.ccall(
          "ph_speak",
          "number",
          ["string", "number", "number"],
          [text, rate, pitch],
        ) as number;
        const at = (rt.ccall("ph_pcm", "number", [], []) as number) >> 1;
        const pcm = new Float32Array(n);
        for (let i = 0; i < n; i++) pcm[i] = rt.HEAP16[at + i]! / 32768;
        return { pcm, sampleRate };
      }),
  };
}
