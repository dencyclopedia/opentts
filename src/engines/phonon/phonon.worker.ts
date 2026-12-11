// Worker entry for Phonon. The package starts its own worker from inside this one.
import { serveAdapter, type ServerScope } from "../../core/engine-worker";
import { PhononAdapter, type PhononModule } from "./adapter";

interface WorkerOptions {
  weightsBase: string;
  runtimeBase: string;
}
const opts = JSON.parse(self.name || "{}") as WorkerOptions;

serveAdapter(
  new PhononAdapter({
    loadPackage: async () =>
      (await import("phonon-tts")).PhononTTS as unknown as PhononModule,
    baseUrl: opts.weightsBase,
    runtimeBase: opts.runtimeBase,
    hasWebGPU: () => typeof navigator !== "undefined" && "gpu" in navigator,
  }),
  self as unknown as ServerScope,
);
