import {
  createEngineClient,
  type EngineClient,
} from "../../core/engine-client";
import { MODELS_BASE } from "../../site.config";
import { KITTEN_REVISION } from "./manifest";

export interface KittenLocations {
  weightsBase?: string;
  runtimeBase?: string;
}

/** Start KittenTTS 2 Nano in a module worker. */
export function createKittenClient(loc: KittenLocations = {}): EngineClient {
  const name = JSON.stringify({
    weightsBase:
      loc.weightsBase ??
      `${MODELS_BASE()}/kitten-tts-2-nano/${KITTEN_REVISION}`,
    runtimeBase: loc.runtimeBase ?? `${MODELS_BASE()}/runtime/ort-1.31.1`,
  });
  return createEngineClient(
    () =>
      new Worker(new URL("./kitten.worker.ts", import.meta.url), {
        type: "module",
        name,
      }),
  );
}
