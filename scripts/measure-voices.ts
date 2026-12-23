// Voice measurements (BUILD.md step 12e): median pitch and words per minute per voice, from the
// rendered samples. Pitch is the median of per-frame autocorrelation peaks over voiced frames
// (75 to 400 Hz, 16 kHz audio, 40 ms frames every 20 ms); words per minute is words in the three
// sentences over their total audio time. Output: data/voices/measurements.json and method.md,
// and the registry `measured` fields. Run after scripts/render-samples.ts. A voice whose clips are
// not all in .models/ keeps its last numbers, so a partial re-render can be measured alone.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

interface Clip {
  model: string;
  voice: string;
  n: number;
  text: string;
  seconds: number;
  file: string;
}
const clips = JSON.parse(
  readFileSync("data/samples/manifest.json", "utf8"),
) as Clip[];

function decode(file: string): Float32Array {
  const r = spawnSync(
    "ffmpeg",
    ["-v", "error", "-i", file, "-f", "f32le", "-ac", "1", "-ar", "16000", "-"],
    { maxBuffer: 1 << 28 },
  );
  if (r.status !== 0) throw new Error(`ffmpeg failed for ${file}`);
  const b = r.stdout;
  return new Float32Array(
    b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength),
  );
}

function pitches(x: Float32Array, sr = 16000): number[] {
  const frame = Math.round(sr * 0.04),
    hop = Math.round(sr * 0.02);
  const lo = Math.floor(sr / 400),
    hi = Math.ceil(sr / 75);
  const out: number[] = [];
  for (let s = 0; s + frame + hi < x.length; s += hop) {
    let e = 0;
    for (let i = 0; i < frame; i++) e += x[s + i]! * x[s + i]!;
    if (e / frame < 1e-4) continue; // silence
    let best = 0,
      bestLag = 0;
    for (let lag = lo; lag <= hi; lag++) {
      let c = 0,
        e2 = 0;
      for (let i = 0; i < frame; i++) {
        c += x[s + i]! * x[s + i + lag]!;
        e2 += x[s + i + lag]! ** 2;
      }
      const r = c / Math.sqrt(e * e2 + 1e-12);
      if (r > best) {
        best = r;
        bestLag = lag;
      }
    }
    if (best > 0.7) out.push(sr / bestLag); // clearly periodic: voiced
  }
  return out;
}
const median = (a: number[]) => {
  const s = [...a].sort((p, q) => p - q);
  return s[Math.floor(s.length / 2)] ?? NaN;
};

const byVoice = new Map<string, Clip[]>();
for (const c of clips)
  byVoice.set(`${c.model}|${c.voice}`, [
    ...(byVoice.get(`${c.model}|${c.voice}`) ?? []),
    c,
  ]);
interface Row {
  model: string;
  voice: string;
  medianPitchHz: number;
  wordsPerMinute: number;
  voicedFrames: number;
}
const outFile = "data/voices/measurements.json";
const last = existsSync(outFile)
  ? (JSON.parse(readFileSync(outFile, "utf8")) as {
      measured: string;
      voices: Row[];
    })
  : null;
/** The date of the oldest number in the file. */
let measured = new Date().toISOString().slice(0, 10);
const rows: Row[] = [];
for (const [key, list] of byVoice) {
  const [model, voice] = key.split("|") as [string, string];
  if (!list.every((c) => existsSync(`.models/${c.file}`))) {
    const kept = last?.voices.find(
      (r) => r.model === model && r.voice === voice,
    );
    if (last && kept) {
      rows.push(kept);
      measured = last.measured;
    }
    continue;
  }
  const all = list.flatMap((c) => pitches(decode(`.models/${c.file}`)));
  const words = list.reduce(
    (n, c) => n + c.text.split(/\s+/).filter(Boolean).length,
    0,
  );
  const secs = list.reduce((n, c) => n + c.seconds, 0);
  if (all.length < 20) {
    console.warn(`${key}: too few voiced frames (${all.length}), skipped`);
    continue;
  }
  rows.push({
    model,
    voice,
    medianPitchHz: Math.round(median(all)),
    wordsPerMinute: Math.round((words / secs) * 60),
    voicedFrames: all.length,
  });
}
mkdirSync("data/voices", { recursive: true });
writeFileSync(
  outFile,
  JSON.stringify({ measured, voices: rows }, null, 1) + "\n",
);
writeFileSync(
  "data/voices/method.md",
  `# Voice measurements

Measured from the pre-rendered preview samples (three sentences per voice, in the voice's own language; \`data/samples/\`).

- **Median pitch (Hz):** per 40 ms frame (every 20 ms) of the 16 kHz decoded MP3, the highest normalised autocorrelation peak for lags between 75 and 400 Hz; frames with a peak above 0.7 and non-silent energy count as voiced; the median over all voiced frames of the three clips. Simple, not a research-grade tracker: octave errors are possible for very low or very high voices.
- **Words per minute:** whitespace-separated words in the three sentences divided by the total audio time, silence included. Sentences differ per language, so compare voices within a language.
- **Sample size:** ${rows.length} voices, three clips each. Re-run after any change to the engines or the sentences.
`,
);
const reg = JSON.parse(readFileSync("registry/models.json", "utf8")) as {
  models: { id: string; voices: { id: string; measured: unknown }[] }[];
};
for (const r of rows) {
  const v = reg.models
    .find((m) => m.id === r.model)
    ?.voices.find((x) => x.id === r.voice);
  if (v)
    v.measured = {
      medianPitchHz: r.medianPitchHz,
      wordsPerMinute: r.wordsPerMinute,
    };
}
writeFileSync("registry/models.json", JSON.stringify(reg, null, 2) + "\n");
console.log(`${rows.length} voices measured`);
