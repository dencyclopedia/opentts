import {
  createEngineClient,
  type EngineClient,
} from "../../core/engine-client";
import { MODELS_BASE } from "../../site.config";
import { espeakBase } from "../espeak";
import { PIPER_REVISION } from "./manifest";

export interface PiperLocations {
  weightsBase?: string;
  runtimeBase?: string;
  espeakBase?: string;
}

/** Start Piper in a module worker. */
export function createPiperClient(loc: PiperLocations = {}): EngineClient {
  const name = JSON.stringify({
    weightsBase: loc.weightsBase ?? `${MODELS_BASE()}/piper/${PIPER_REVISION}`,
    runtimeBase: loc.runtimeBase ?? `${MODELS_BASE()}/runtime/ort-1.31.1`,
    espeakBase: loc.espeakBase ?? espeakBase(),
  });
  return createEngineClient(
    () =>
      new Worker(new URL("./piper.worker.ts", import.meta.url), {
        type: "module",
        name,
      }),
  );
}
