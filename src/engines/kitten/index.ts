import {
  createEngineClient,
  type EngineClient,
} from "../../core/engine-client";
import { MODELS_BASE } from "../../site.config";
import { KITTEN_MINI_REVISION, KITTEN_REVISION } from "./manifest";

export interface KittenLocations {
  weightsBase?: string;
  runtimeBase?: string;
  /** "nano" (default) or "mini". */
  variant?: "nano" | "mini";
}

/** Start KittenTTS 2 (Nano or Mini) in a module worker. */
export function createKittenClient(loc: KittenLocations = {}): EngineClient {
  const mini = loc.variant === "mini";
  const name = JSON.stringify({
    variant: mini ? "mini" : "nano",
    weightsBase:
      loc.weightsBase ??
      (mini
        ? `${MODELS_BASE()}/kitten-tts-2-mini/${KITTEN_MINI_REVISION}`
        : `${MODELS_BASE()}/kitten-tts-2-nano/${KITTEN_REVISION}`),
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
