// Small helpers shared by the task-page islands.
export function saveBytes(bytes: Uint8Array, name: string, mime: string): void {
  const url = URL.createObjectURL(
    new Blob([bytes as BlobPart], { type: mime }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export const mmss = (s: number): string =>
  `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

let ctx: AudioContext | null = null;
let current: AudioBufferSourceNode | null = null;

/**
 * Create and resume the shared AudioContext. Call it synchronously inside the click handler,
 * before any await: mobile browsers only allow audio to start from a tap, and speech takes
 * seconds to generate, so playing after the await would otherwise be silent.
 */
export function unlockAudio(): void {
  ctx ??= new AudioContext();
  void ctx.resume();
}

/** Play mono PCM. Stops whatever this helper played before. Resolves when it ends or is stopped. */
export function playPcm(
  audio: Float32Array,
  sampleRate: number,
  onStart?: (startedAt: number, ctx: AudioContext) => void,
): Promise<void> {
  stopPcm();
  ctx ??= new AudioContext();
  void ctx.resume();
  const buf = ctx.createBuffer(1, audio.length, sampleRate);
  buf.copyToChannel(audio as Float32Array<ArrayBuffer>, 0);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.connect(ctx.destination);
  current = src;
  return new Promise((resolve) => {
    src.onended = () => {
      if (current === src) current = null;
      resolve();
    };
    src.start();
    onStart?.(ctx!.currentTime, ctx!);
  });
}

export function stopPcm(): void {
  try {
    current?.stop();
  } catch {
    /* already stopped */
  }
  current = null;
}

export function peaksOf(audio: Float32Array, bins: number): number[] {
  const out: number[] = [];
  const step = Math.max(1, Math.floor(audio.length / bins));
  for (let b = 0; b < bins; b++) {
    let m = 0;
    for (let i = b * step; i < Math.min(audio.length, (b + 1) * step); i++)
      m = Math.max(m, Math.abs(audio[i]!));
    out.push(m);
  }
  return out;
}
