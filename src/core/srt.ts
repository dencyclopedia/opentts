// Timing exports for video editors (voice-over generator).
export interface Cue {
  text: string;
  start: number;
  end: number;
}

const pad = (n: number, w = 2) => String(Math.floor(n)).padStart(w, "0");
export function srtTime(sec: number): string {
  const ms = Math.round(sec * 1000);
  return `${pad(ms / 3_600_000)}:${pad((ms % 3_600_000) / 60_000)}:${pad((ms % 60_000) / 1000)},${pad(ms % 1000, 3)}`;
}

export function toSrt(cues: Cue[]): string {
  return cues
    .map(
      (c, i) =>
        `${i + 1}\n${srtTime(c.start)} --> ${srtTime(c.end)}\n${c.text.trim()}\n`,
    )
    .join("\n");
}

export interface Timed {
  /** Seconds of speech. */
  seconds: number;
  /** Silence after the line. */
  pause: number;
}

/** Start and end of each line when they play one after another. */
export function layout(lines: Timed[]): { start: number; end: number }[] {
  let t = 0;
  return lines.map((l) => {
    const start = t;
    t += l.seconds + l.pause;
    return { start, end: start + l.seconds };
  });
}
