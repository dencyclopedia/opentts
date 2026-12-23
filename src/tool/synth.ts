// Drive an engine without the tool UI (task pages: pronunciation, robot voice, audiobook, voice-over).
// One engine at a time, WASM by default; the model files come from the same cache as the tool.
import type { Device } from "../core/adapter";
import type { PcmChunk } from "../core/audio/wav";
import { stitch } from "../core/audio/wav";
import { createEngineById } from "./browser";

export interface Synth {
  readonly modelId: string;
  speak(
    voiceId: string,
    text: string,
    settings?: Record<string, unknown>,
    signal?: AbortSignal,
  ): Promise<PcmChunk>;
  close(): void;
}

class SynthError extends Error {}

export async function openSynth(
  modelId: string,
  opts: {
    device?: Device;
    /** The first voice that will speak: only its language is downloaded. */
    voiceId?: string;
    onProgress?: (loaded: number, total: number) => void;
    signal?: AbortSignal;
  } = {},
): Promise<Synth> {
  const client = createEngineById(modelId);
  const r = await client.load({
    device: opts.device ?? "wasm",
    ...(opts.voiceId ? { voiceId: opts.voiceId } : {}),
    onProgress: opts.onProgress ?? (() => undefined),
    ...(opts.signal ? { signal: opts.signal } : {}),
  });
  if (!r.ok) {
    client.dispose();
    throw new SynthError(`Could not load ${modelId}: ${r.reason}`);
  }
  return {
    modelId,
    async speak(voiceId, text, settings = {}, signal) {
      const parts: PcmChunk[] = [];
      await client.speak(
        { text, voiceId, settings, ...(signal ? { signal } : {}) },
        (c) => parts.push({ audio: c.audio, sampleRate: c.sampleRate }),
      );
      // Engines speak one sentence-sized chunk at a time: join them with a short pause.
      return stitch(parts, { gapMs: 120 });
    },
    close: () => client.dispose(),
  };
}
