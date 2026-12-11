import {
  createEngineClient,
  type EngineClient,
} from "../../core/engine-client";
import { MODELS_BASE } from "../../site.config";
import { PHONON_REVISION } from "./manifest";

export interface PhononLocations {
  weightsBase?: string;
  runtimeBase?: string;
}

/** Start Phonon 31m in a module worker. */
export function createPhononClient(loc: PhononLocations = {}): EngineClient {
  const name = JSON.stringify({
    weightsBase:
      loc.weightsBase ?? `${MODELS_BASE()}/phonon-31m-en/${PHONON_REVISION}`,
    runtimeBase: loc.runtimeBase ?? `${MODELS_BASE()}/runtime/phonon-tts-0.8.5`,
  });
  return createEngineClient(
    () =>
      new Worker(new URL("./phonon.worker.ts", import.meta.url), {
        type: "module",
        name,
      }),
  );
}
