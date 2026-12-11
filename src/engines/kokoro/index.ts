import {
  createEngineClient,
  type EngineClient,
} from "../../core/engine-client";
import { MODELS_BASE } from "../../site.config";
import { KOKORO_REVISION } from "./manifest";

export interface KokoroLocations {
  weightsBase?: string;
  runtimeBase?: string;
}

/** Start Kokoro in a module worker. */
export function createKokoroClient(loc: KokoroLocations = {}): EngineClient {
  const name = JSON.stringify({
    weightsBase:
      loc.weightsBase ?? `${MODELS_BASE()}/kokoro-82m/${KOKORO_REVISION}`,
    runtimeBase: loc.runtimeBase ?? `${MODELS_BASE()}/runtime/ort-1.31.1`,
  });
  return createEngineClient(
    () =>
      new Worker(new URL("./kokoro.worker.ts", import.meta.url), {
        type: "module",
        name,
      }),
  );
}
