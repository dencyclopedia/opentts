// Worker entry for Kokoro. Model and runtime files come from our own storage, never a CDN.
import { loadEspeakPhonemizer } from "../espeak";
import { serveAdapter, type ServerScope } from "../../core/engine-worker";
import { KokoroAdapter, type OrtRuntime } from "./adapter";

interface WorkerOptions {
  weightsBase: string;
  runtimeBase: string;
  espeakBase?: string;
}
const opts = JSON.parse(self.name || "{}") as WorkerOptions;

async function loadRuntime(device: "webgpu" | "wasm"): Promise<OrtRuntime> {
  const ort =
    device === "webgpu"
      ? await import("onnxruntime-web/webgpu")
      : await import("onnxruntime-web/wasm");
  ort.env.wasm.wasmPaths = opts.runtimeBase.replace(/\/?$/, "/");
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.proxy = false;
  return ort as unknown as OrtRuntime;
}

serveAdapter(
  new KokoroAdapter({
    loadRuntime,
    loadPhonemizer: () => loadEspeakPhonemizer(opts.espeakBase),
    baseUrl: opts.weightsBase,
    hasWebGPU: () => typeof navigator !== "undefined" && "gpu" in navigator,
  }),
  self as unknown as ServerScope,
);
