// Worker entry for eSpeak NG as a speech engine.
import { serveAdapter, type ServerScope } from "../../core/engine-worker";
import { EspeakAdapter } from "./adapter";
import type { EspeakFactory } from "./phonemizer";

interface WorkerOptions {
  baseUrl: string;
}
const opts = JSON.parse(self.name || "{}") as WorkerOptions;

serveAdapter(
  new EspeakAdapter({
    baseUrl: opts.baseUrl,
    loadFactory: async () =>
      (
        (await import("../../../vendor/espeak/espeak.mjs")) as unknown as {
          default: EspeakFactory;
        }
      ).default,
    hasWebGPU: () => false,
  }),
  self as unknown as ServerScope,
);
