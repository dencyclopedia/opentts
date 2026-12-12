import {
  createEngineClient,
  type EngineClient,
} from "../../core/engine-client";
import { MODELS_BASE } from "../../site.config";
import { POCKET_REVISION } from "./manifest";

export interface PocketLocations {
  weightsBase?: string;
  runtimeBase?: string;
}

/** Start Pocket TTS in a module worker. */
export function createPocketClient(loc: PocketLocations = {}): EngineClient {
  const name = JSON.stringify({
    weightsBase:
      loc.weightsBase ?? `${MODELS_BASE()}/pocket-tts/${POCKET_REVISION}`,
    runtimeBase: loc.runtimeBase ?? `${MODELS_BASE()}/runtime/ort-1.31.1`,
  });
  return createEngineClient(
    () =>
      new Worker(new URL("./pocket.worker.ts", import.meta.url), {
        type: "module",
        name,
      }),
  );
}
