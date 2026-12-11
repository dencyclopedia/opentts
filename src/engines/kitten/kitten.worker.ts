// Worker entry for KittenTTS 2 Nano. Model and runtime files come from our own storage.
import { serveAdapter, type ServerScope } from "../../core/engine-worker";
import { KittenAdapter, type OrtRuntime } from "./adapter";

interface WorkerOptions {
  weightsBase: string;
  runtimeBase: string;
}
const opts = JSON.parse(self.name || "{}") as WorkerOptions;

serveAdapter(
  new KittenAdapter({
    loadRuntime: async () => {
      const ort = await import("onnxruntime-web/wasm");
      ort.env.wasm.wasmPaths = opts.runtimeBase.replace(/\/?$/, "/");
      ort.env.wasm.numThreads = 1;
      ort.env.wasm.proxy = false;
      return ort as unknown as OrtRuntime;
    },
    loadPhonemizer: async () => (await import("phonemizer")).phonemize,
    baseUrl: opts.weightsBase,
  }),
  self as unknown as ServerScope,
);
