// Worker entry for KittenTTS 2 (Nano or Mini). Model and runtime files come from our own storage.
import { loadEspeakPhonemizer } from "../espeak";
import { serveAdapter, type ServerScope } from "../../core/engine-worker";
import { KittenAdapter, type OrtRuntime } from "./adapter";

interface WorkerOptions {
  weightsBase: string;
  runtimeBase: string;
  espeakBase?: string;
  variant?: "nano" | "mini";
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
    loadPhonemizer: () => loadEspeakPhonemizer(opts.espeakBase),
    baseUrl: opts.weightsBase,
    variant: opts.variant ?? "nano",
  }),
  self as unknown as ServerScope,
);
