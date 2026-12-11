// Worker entry for Piper. Model, runtime and eSpeak files come from our own storage.
import { serveAdapter, type ServerScope } from "../../core/engine-worker";
import type { EspeakFactory } from "../espeak/phonemizer";
import { PiperAdapter, type OrtRuntime } from "./adapter";

interface WorkerOptions {
  weightsBase: string;
  runtimeBase: string;
  espeakBase: string;
}
const opts = JSON.parse(self.name || "{}") as WorkerOptions;

serveAdapter(
  new PiperAdapter({
    loadRuntime: async () => {
      const ort = await import("onnxruntime-web/wasm");
      ort.env.wasm.wasmPaths = opts.runtimeBase.replace(/\/?$/, "/");
      ort.env.wasm.numThreads = 1;
      ort.env.wasm.proxy = false;
      return ort as unknown as OrtRuntime;
    },
    espeak: {
      baseUrl: opts.espeakBase,
      loadFactory: async () =>
        (
          (await import("../../../vendor/espeak/espeak.mjs")) as unknown as {
            default: EspeakFactory;
          }
        ).default,
    },
    baseUrl: opts.weightsBase,
  }),
  self as unknown as ServerScope,
);
