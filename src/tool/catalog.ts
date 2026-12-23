// What the tool offers: models and voices as the UI sees them. Production builds read the registry
// (visible models only); dev pages and tests add the fake engine.
import { registry, visibleModels, visibleVoices } from "../core/registry";
import type { Setting } from "../core/registry-types";
import { FAKE_MODEL } from "../engines/fake";
import samples from "../../data/samples/manifest.json";

/** model/voice -> base languages in which a clip rendered and passed the audio self-check. */
const TESTED = new Map<string, Set<string>>();
for (const r of samples as {
  model: string;
  voice: string;
  language: string;
  selfcheck: boolean;
}[])
  if (r.selfcheck) {
    const k = `${r.model}/${r.voice}`;
    TESTED.set(k, (TESTED.get(k) ?? new Set()).add(r.language));
  }

export interface ToolVoice {
  id: string;
  name: string;
  languages: string[];
  accent: string | null;
  gender: string;
  commercialUse: boolean;
  /** Pre-rendered sample URL (plays without downloading the model). */
  sample: string | null;
  /** Languages tested for this voice (a clip passed the audio check); drives the default voice. */
  tested?: string[];
}

export interface ToolModel {
  id: string;
  name: string;
  /** Download size of the weights in bytes (0 = unknown). */
  bytes: number;
  /** The same with the larger graphics-card weights, for engines that have a separate file for it. */
  gpuBytes?: number;
  /** Pinned upstream revision (changes invalidate remembered GPU failures). */
  revision: string;
  /** Weight URLs, used to find out whether the model is cached. */
  weightUrls: string[];
  settings: Setting[];
  voices: ToolVoice[];
  languages: string[];
  /** The fake engine: dev pages and tests only. */
  fake: boolean;
  /** Sample rate hint for exports when the engine does not say (never used for decoding). */
  commercialUse: boolean;
}

export function settingTier(s: Setting): "main" | "advanced" {
  return s.tier ?? (s.key === "speed" ? "main" : "advanced");
}

/**
 * The large file only this voice (or its language) needs, or undefined when every voice shares one
 * model. Piper has a model per voice, Kitten Nano and Pocket one per language: having another voice
 * of the same model on the device does not mean this one is there.
 */
export function voiceWeightUrl(
  m: Pick<ToolModel, "weightUrls" | "voices">,
  voiceId: string,
): string | undefined {
  const lang = m.voices
    .find((v) => v.id === voiceId)
    ?.languages[0]?.split("-")[0];
  const end = (re: RegExp) => m.weightUrls.find((u) => re.test(u));
  const id = voiceId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return (
    // Supertonic: the 8-bit model, so that a visitor who only has the old full-size files counts
    // as someone who still has to download it.
    end(/vector_estimator\.int8\.onnx\.1$/) ??
    end(new RegExp(`/${id}\\.int8\\.onnx$`)) ??
    end(new RegExp(`_nano_${lang}\\.onnx$`)) ??
    (lang === "en"
      ? end(/(?<!\/[a-z]{2})\/flow_lm_main_int8\.onnx$/)
      : end(new RegExp(`/${lang}/flow_lm_main_int8\\.onnx$`)))
  );
}

/**
 * What a first run typically downloads: one runtime variant (the CPU one, the smallest of a
 * language or voice family), its config, and one voice. Summing every file would count
 * alternatives (processor and graphics card, eight languages) that nobody downloads together.
 */
export function typicalDownloadBytes(m: {
  family: string;
  weights: { bytes: number; variant: string; file?: string }[];
}): number {
  const sum = (xs: { bytes: number }[]) => xs.reduce((n, x) => n + x.bytes, 0);
  const min = (xs: { bytes: number }[]) =>
    xs.length ? Math.min(...xs.map((x) => x.bytes)) : 0;
  const w = m.weights;
  const by = (re: RegExp) => w.filter((x) => re.test(x.variant));
  switch (m.family) {
    case "kokoro":
      return sum(by(/^(wasm-int8|config)$/)) + min(by(/^voice$/));
    case "kitten":
      return min(by(/^wasm-/)) + sum(by(/^config$/)) + min(by(/^voices-/));
    case "phonon":
      return sum(by(/^(q8|config)$/)) + min(by(/^voice$/));
    case "piper":
      return min(by(/^voice-model$/)) + min(by(/^voice-config$/));
    case "pocket":
      // English files (no folder) plus the smallest voice; other languages download on demand.
      return (
        sum(w.filter((x) => x.variant !== "voice" && !x.file?.includes("/"))) +
        min(by(/^voice$/))
      );
    case "espeak":
      return sum(by(/^(runtime|data)$/)) + min(by(/^dict$/));
    default:
      return sum(w.filter((x) => x.variant !== "voice")) + min(by(/^voice$/));
  }
}

/** `typicalDownloadBytes` when the engine runs on the graphics card; 0 when it uses the same files. */
export function gpuDownloadBytes(
  m: Parameters<typeof typicalDownloadBytes>[0],
): number {
  const sum = (re: RegExp) =>
    m.weights.reduce((n, x) => n + (re.test(x.variant) ? x.bytes : 0), 0);
  const gpu = sum(/^webgpu-/);
  return gpu && typicalDownloadBytes(m) - sum(/^wasm-int8$/) + gpu;
}

export function catalogFromRegistry(reg = registry): ToolModel[] {
  return visibleModels(reg).map((m) => {
    const gpuBytes = gpuDownloadBytes(m);
    const voices = visibleVoices(m).map<ToolVoice>((v) => ({
      id: v.id,
      name: v.name,
      languages: v.languages,
      accent: v.accent,
      gender: v.gender,
      commercialUse: v.license.commercialUse,
      // The registry keeps the path inside the models bucket; the Worker serves it under /models/.
      sample: v.sample ? `/models/${v.sample}` : null,
      tested: [...(TESTED.get(`${m.id}/${v.id}`) ?? [])],
    }));
    return {
      id: m.id,
      name: m.name,
      revision:
        m.source.weightsRepo?.revision ?? m.source.revision ?? "unpinned",
      bytes: typicalDownloadBytes(m),
      ...(gpuBytes ? { gpuBytes } : {}),
      weightUrls: m.weights.map((w) => w.url),
      settings: m.settings,
      voices,
      languages: [...new Set(voices.flatMap((v) => v.languages))],
      fake: false,
      commercialUse: m.license.commercialUse === true,
    };
  });
}

/** The fake engine as a catalogue entry. `bytes` is what its simulated download reports. */
export function fakeModel(bytes = 40_000_000): ToolModel {
  return {
    id: FAKE_MODEL.id,
    name: FAKE_MODEL.name,
    revision: "fake",
    bytes,
    weightUrls: [],
    settings: FAKE_MODEL.settings.map((s) => ({ ...s })),
    voices: FAKE_MODEL.voices.map((v) => ({
      id: v.id,
      name: v.name,
      languages: ["en-US"],
      accent: "American",
      gender: v.gender,
      commercialUse: true,
      sample: null,
    })),
    languages: ["en-US"],
    fake: true,
    commercialUse: true,
  };
}

/** Another model with the same language and a smaller download, for the "slow here" hint. */
export function smallerAlternative(
  catalog: ToolModel[],
  current: ToolModel,
): ToolModel | null {
  const lang = current.languages[0]?.split("-")[0];
  const smaller = catalog
    .filter(
      (m) =>
        m.id !== current.id &&
        !m.fake &&
        m.bytes > 0 &&
        m.bytes < current.bytes &&
        m.languages.some((l) => l.split("-")[0] === lang),
    )
    .sort((a, b) => a.bytes - b.bytes);
  return smaller[0] ?? null;
}

export const formatBytes = (n: number): string =>
  n >= 1e9
    ? `${(n / 1e9).toFixed(1)} GB`
    : n >= 1e6
      ? `${Math.round(n / 1e6)} MB`
      : `${Math.max(1, Math.round(n / 1e3))} KB`;
