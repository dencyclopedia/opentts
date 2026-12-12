// Worker entry for Pocket TTS. The ONNX Runtime files are self-hosted (never a third-party CDN).
import { serveAdapter, type ServerScope } from "../../core/engine-worker";
import { PocketAdapter, type OrtRuntime } from "./adapter";

interface WorkerOptions {
  weightsBase: string;
  runtimeBase: string;
}
const opts = JSON.parse(self.name || "{}") as WorkerOptions;

async function loadRuntime(): Promise<OrtRuntime> {
  const ort = await import("onnxruntime-web/wasm");
  ort.env.wasm.wasmPaths = opts.runtimeBase.replace(/\/?$/, "/");
  ort.env.wasm.numThreads = 1; // no cross-origin isolation, so no threads
  ort.env.wasm.proxy = false;
  return ort as unknown as OrtRuntime;
}

serveAdapter(
  new PocketAdapter({ loadRuntime, baseUrl: opts.weightsBase }),
  self as unknown as ServerScope,
);
