// Real browser dependencies for the controller (storage, audio, files). Everything here is
// guarded so that importing it on the server does not touch browser globals.
import { track } from "../core/events";
import { MODELS_BASE, R2_BASE } from "../site.config";
import { createKittenClient } from "../engines/kitten";
import { createEspeakClient } from "../engines/espeak";
import { createPiperClient } from "../engines/piper";
import { createPhononClient } from "../engines/phonon";
import { createKokoroClient } from "../engines/kokoro";
import { createSupertonicClient } from "../engines/supertonic";
import { createPocketClient } from "../engines/pocket";
import {
  StreamingPlayer,
  type AudioContextLike,
  type PlayerEvents,
} from "../core/audio/player";
import { startAnalyserLoop, type AnalyserLike } from "../core/audio/analyser";
import { probeDevice, type KeyValueStore } from "../core/device";
import type { EngineClient } from "../core/engine-client";
import { ModelStore } from "../core/storage";
import { IdbAudioStore, storageRoom } from "../core/audio/chunk-store";
import { createFakeClient } from "../engines/fake";
import type { FakeOptions } from "../engines/fake/adapter";
import { voiceWeightUrl, type ToolModel } from "./catalog";
import {
  ToolController,
  type ControllerDeps,
  type DownloadedModel,
} from "./controller";

function browserKv(): KeyValueStore | null {
  try {
    const ls = globalThis.localStorage;
    ls.getItem("probe");
    return ls;
  } catch {
    return null; // blocked (private mode, cookies off): settings last for this visit only
  }
}

/** Engines by model id. Real engines register here as their steps land (docs/BUILD.md step 10). */
const ENGINE_FACTORIES: Record<string, () => EngineClient> = {
  "supertonic-3": () => createSupertonicClient(),
  "kokoro-82m": () => createKokoroClient(),
  "kitten-tts-2-nano": () => createKittenClient(),
  "kitten-tts-2-mini": () => createKittenClient({ variant: "mini" }),
  "phonon-31m-en": () => createPhononClient(),
  "espeak-ng": () => createEspeakClient(),
  piper: () => createPiperClient(),
  "pocket-tts": () => createPocketClient(),
};

/** Start an engine by model id (task pages that drive an engine without the tool UI). */
export function createEngineById(id: string): EngineClient {
  const make = ENGINE_FACTORIES[id];
  if (!make) throw new Error(`No engine is available for ${id}`);
  return make();
}

function engineFor(model: ToolModel, fake: FakeOptions): EngineClient {
  if (model.fake) return createFakeClient({ ...fake, modelBytes: model.bytes });
  const make = ENGINE_FACTORIES[model.id];
  if (!make) throw new Error(`No engine is available for ${model.name}`);
  return make();
}

export interface BrowserOptions {
  catalog: ToolModel[];
  fake?: FakeOptions;
  textLimit?: number;
}

/** Keep the screen awake while a long text is generated; re-acquired when the tab comes back. */
function keepAwake(): () => void {
  type Lock = { release(): Promise<void> };
  const nav = navigator as Navigator & {
    wakeLock?: { request(t: "screen"): Promise<Lock> };
  };
  if (!nav.wakeLock) return () => undefined;
  let lock: Lock | null = null;
  let off = false;
  const get = () =>
    nav.wakeLock!.request("screen").then(
      (l) => {
        if (off) void l.release();
        else lock = l;
      },
      () => undefined, // refused (battery saver, not visible): the run still works
    );
  const again = () => {
    if (!off && document.visibilityState === "visible") void get();
  };
  void get();
  document.addEventListener("visibilitychange", again);
  return () => {
    off = true;
    document.removeEventListener("visibilitychange", again);
    void lock?.release().catch(() => undefined);
  };
}

function browserDeps({
  catalog,
  fake = {},
  textLimit,
}: BrowserOptions): ControllerDeps {
  const kv = browserKv();
  const store = new ModelStore();
  let ctx: AudioContextLike | null = null;

  // The registry lists the bucket's public address, but the engines download from MODELS_BASE()
  // (this site's own /models path until the bucket has a custom domain), and the cache is keyed by
  // the address that was fetched. Look up the same address, or the model never counts as downloaded.
  const local = (u: string) =>
    u.startsWith(R2_BASE) ? MODELS_BASE() + u.slice(R2_BASE.length) : u;
  const isCached = async (m: ToolModel, voiceId?: string): Promise<boolean> => {
    if (m.fake) return kv?.getItem(`cached:${m.id}`) === "1";
    if (m.weightUrls.length === 0) return false;
    const own = voiceId ? voiceWeightUrl(m, voiceId) : undefined;
    if (own) return store.has(local(own));
    // An engine fetches only the files for the language or voice in use, so a model counts as
    // downloaded once any of its files is stored; it fetches the rest on demand.
    const has = await Promise.all(m.weightUrls.map((u) => store.has(local(u))));
    return has.some(Boolean);
  };

  return {
    catalog,
    ...(textLimit ? { textLimit } : {}),
    kv,
    createClient: (m) => engineFor(m, fake),
    createPlayer: (events: PlayerEvents) => {
      ctx ??= new AudioContext() as unknown as AudioContextLike;
      let stopLoop: (() => void) | null = null;
      const end = () => {
        stopLoop?.();
        stopLoop = null;
      };
      const player = new StreamingPlayer(ctx, {
        ...events,
        // The visuals read the analyser only while sound plays (docs/DESIGN.md §5.1).
        onState: (st) => {
          if (st === "playing" && !stopLoop)
            stopLoop = startAnalyserLoop(analyser);
          else if (st === "idle" || st === "ended") end();
          events.onState?.(st);
        },
      });
      const analyser = player.analyser as AnalyserLike;
      analyser.fftSize = 512;
      return player;
    },
    // The fake engine can simulate the browser's WebGPU support (tests and the dev page).
    probe: async () => {
      const info = await probeDevice();
      return fake.webgpu === undefined
        ? info
        : { ...info, webgpu: fake.webgpu };
    },
    isCached,
    markCached: async (m) => {
      if (m.fake) kv?.setItem(`cached:${m.id}`, "1"); // real models are cached by ModelStore itself
    },
    listDownloaded: async (): Promise<DownloadedModel[]> => {
      const out: DownloadedModel[] = [];
      for (const m of catalog)
        if (await isCached(m))
          out.push({ modelId: m.id, name: m.name, bytes: m.bytes });
      return out;
    },
    removeDownloaded: async (m) => {
      if (m.fake) kv?.removeItem(`cached:${m.id}`);
      else for (const u of m.weightUrls) await store.remove(local(u));
    },
    createMp3: async (rate) =>
      (await import("../core/audio/mp3")).createMp3Stream(rate),
    createAudioStore: () => new IdbAudioStore(),
    storageRoom,
    keepAwake,
    save: ({ blob, name }) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    },
    track,
    isOnline: () =>
      typeof navigator === "undefined" ? true : navigator.onLine,
    now: () => performance.now(),
  };
}

export interface UrlParams {
  /** "<modelId>:<voiceId>" */
  voice: string | null;
  text: string | null;
  fake: FakeOptions;
}

/** ?voice=model:voice&text=...; the text never leaves the page. ?fake={...} configures the fake engine. */
export function readUrlParams(search: string, allowFake: boolean): UrlParams {
  const p = new URLSearchParams(search);
  let fake: FakeOptions = {};
  const raw = p.get("fake");
  if (allowFake && raw) {
    try {
      fake = JSON.parse(raw) as FakeOptions;
    } catch {
      /* ignore bad JSON */
    }
  }
  return { voice: p.get("voice"), text: p.get("text"), fake };
}

export function pickInitial(
  catalog: ToolModel[],
  voiceParam: string | null,
  kv: KeyValueStore | null,
  preset: { modelId?: string | undefined; language?: string | undefined } = {},
) {
  const remembered = kv?.getItem("voice") ?? null;
  if (!voiceParam) {
    const base = (l: string) => l.split("-")[0]!.toLowerCase();
    const lang = preset.language;
    if (preset.modelId && (!lang || lang === "en")) {
      // A model page opens on its own model: the remembered voice only counts if it belongs to it.
      const m = catalog.find((x) => x.id === preset.modelId);
      if (m && m.voices.length) {
        const [rm, rv] = remembered?.split(":") ?? [];
        const keep = rm === m.id ? m.voices.find((v) => v.id === rv) : null;
        return { modelId: m.id, voiceId: (keep ?? m.voices[0]!).id };
      }
    } else if (lang && lang !== "en") {
      const speaks = (v: ToolModel["voices"][number]) =>
        (v.tested ?? []).includes(lang) ||
        (!v.tested?.length && v.languages.some((l) => base(l) === lang));
      const [rm, rv] = remembered?.split(":") ?? [];
      const rem = catalog
        .find((x) => x.id === rm)
        ?.voices.find((v) => v.id === rv);
      if (rem && speaks(rem)) return { modelId: rm!, voiceId: rv! };
      // A language page may name the model its tests recommend; otherwise the first that speaks it.
      const first = catalog.filter((m) => m.id === preset.modelId);
      for (const m of [...first, ...catalog]) {
        const v = m.voices.find(speaks);
        if (v) return { modelId: m.id, voiceId: v.id };
      }
    }
  }
  const want = voiceParam ?? remembered;
  const [mid, vid] = want?.split(":") ?? [];
  const model = catalog.find((m) => m.id === mid) ?? catalog[0];
  if (!model) throw new Error("The tool has no models");
  const voice = model.voices.find((v) => v.id === vid) ?? model.voices[0];
  if (!voice) throw new Error(`${model.name} has no voices`);
  return { modelId: model.id, voiceId: voice.id };
}

export function createBrowserController(
  opts: BrowserOptions & {
    voice?: string | null;
    text?: string | null;
    presetModelId?: string | undefined;
    language?: string | undefined;
  },
): ToolController {
  const deps = browserDeps(opts);
  const init = pickInitial(opts.catalog, opts.voice ?? null, deps.kv, {
    modelId: opts.presetModelId,
    language: opts.language,
  });
  const controller = new ToolController(deps, {
    ...init,
    text: opts.text ?? "",
  });
  // A language page on a model that takes a language setting (Supertonic) speaks that language.
  const lang = opts.language;
  if (lang && lang !== "en") {
    const setting = controller.model.settings.find((x) => x.key === "language");
    if (setting?.options?.some((o) => o.value === lang))
      controller.presetSetting("language", lang);
  }
  return controller;
}
