import { createEngineClient } from "../../core/engine-client";
import { MODELS_BASE } from "../../site.config";
import { ESPEAK_REVISION } from "./manifest";
import {
  createEspeakPhonemizer,
  type EspeakFactory,
  type Phonemizer,
} from "./phonemizer";

/** Where our eSpeak NG build lives in the models bucket. */
export const espeakBase = (): string =>
  `${MODELS_BASE()}/runtime/espeak-ng-${ESPEAK_REVISION.slice(0, 12)}`;

/** Start the phonemizer inside an engine worker. */
export function loadEspeakPhonemizer(
  baseUrl: string = espeakBase(),
  signal?: AbortSignal,
): Promise<Phonemizer> {
  return createEspeakPhonemizer(
    {
      baseUrl,
      loadFactory: async () =>
        (
          (await import("../../../vendor/espeak/espeak.mjs")) as unknown as {
            default: EspeakFactory;
          }
        ).default,
    },
    signal,
  );
}

/** Start eSpeak NG as a speech engine in a module worker. */
export function createEspeakClient(baseUrl: string = espeakBase()) {
  return createEngineClient(
    () =>
      new Worker(new URL("./espeak.worker.ts", import.meta.url), {
        type: "module",
        name: JSON.stringify({ baseUrl }),
      }),
  );
}
