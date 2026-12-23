import { useEffect, useMemo, useRef, useState } from "react";
import { encodeWav, stitch, type PcmChunk } from "../../core/audio/wav";
import { layout, toSrt } from "../../core/srt";
import { openSynth, type Synth } from "../../tool/synth";
import type { TaskVoice } from "./types";
import { mmss, playPcm, saveBytes, stopPcm } from "./util";

interface Line {
  id: number;
  text: string;
  voice: string; // "model/voice"
  pause: number;
}
interface Made {
  key: string;
  pcm: PcmChunk;
}

const RATE = 24000;
let nextId = 1;
const newLine = (voice: string, text = ""): Line => ({
  id: nextId++,
  text,
  voice,
  pause: 0.4,
});

/** Voice-over generator (docs/DESIGN.md §6.10): lines, voices and pauses on a timeline. */
export default function VoiceOver({ voices }: { voices: TaskVoice[] }) {
  const [commercialOnly, setCommercialOnly] = useState(true);
  const pool = voices.filter((v) => !commercialOnly || v.commercial);
  const first = `${pool[0]!.modelId}/${pool[0]!.voiceId}`;
  const [lines, setLines] = useState<Line[]>(() => [
    newLine(first, "Welcome to the show."),
    newLine(first, "Today we look at how speech is made."),
  ]);
  const [made, setMade] = useState<Record<number, Made>>({});
  const [running, setRunning] = useState(false);
  const [msg, setMsg] = useState("");
  const [playing, setPlaying] = useState(false);
  const [head, setHead] = useState(0);
  const abort = useRef<AbortController | null>(null);
  const raf = useRef(0);

  useEffect(
    () => () => {
      abort.current?.abort();
      stopPcm();
      cancelAnimationFrame(raf.current);
    },
    [],
  );

  const keyOf = (l: Line) => `${l.voice}|${l.text.trim()}`;
  const ready = lines.every((l) => made[l.id]?.key === keyOf(l));
  const timed = lines.map((l) => ({
    seconds: made[l.id]
      ? made[l.id]!.pcm.audio.length / made[l.id]!.pcm.sampleRate
      : 0,
    pause: l.pause,
  }));
  const spans = layout(timed);
  const total = spans.length
    ? spans[spans.length - 1]!.end + (lines[lines.length - 1]?.pause ?? 0)
    : 0;

  const update = (id: number, patch: Partial<Line>) =>
    setLines((ls) => ls.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  const move = (i: number, d: number) =>
    setLines((ls) => {
      const j = i + d;
      if (j < 0 || j >= ls.length) return ls;
      const n = [...ls];
      [n[i], n[j]] = [n[j]!, n[i]!];
      return n;
    });

  const generate = async () => {
    setRunning(true);
    setMsg("");
    const ac = new AbortController();
    abort.current = ac;
    let synth: Synth | null = null;
    try {
      // One model at a time keeps memory low: sort the lines that need work by model.
      const todo = lines.filter(
        (l) => l.text.trim() && made[l.id]?.key !== keyOf(l),
      );
      const byModel = [...new Set(todo.map((l) => l.voice.split("/")[0]!))];
      let n = 0;
      for (const modelId of byModel) {
        setMsg(
          `Loading ${voices.find((v) => v.modelId === modelId)?.modelName}…`,
        );
        const lines = todo.filter((x) => x.voice.startsWith(modelId + "/"));
        synth = await openSynth(modelId, {
          voiceId: lines[0]!.voice.split("/")[1]!,
          signal: ac.signal,
        });
        for (const l of lines) {
          if (ac.signal.aborted) throw new Error("Stopped");
          setMsg(`Line ${++n} of ${todo.length}…`);
          const r = await synth.speak(
            l.voice.split("/")[1]!,
            l.text.trim(),
            {},
            ac.signal,
          );
          setMade((m) => ({ ...m, [l.id]: { key: keyOf(l), pcm: r } }));
        }
        synth.close();
        synth = null;
      }
      setMsg("Done.");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    }
    synth?.close();
    setRunning(false);
  };

  const mix = (): PcmChunk => {
    // Each line is followed by its pause; the last pause is dropped.
    const parts: PcmChunk[] = [];
    lines.forEach((l, i) => {
      const pcm = made[l.id]!.pcm;
      parts.push(pcm);
      if (i < lines.length - 1)
        parts.push({
          audio: new Float32Array(Math.round(l.pause * pcm.sampleRate)),
          sampleRate: pcm.sampleRate,
        });
    });
    return stitch(parts, { gapMs: 0, sampleRate: RATE });
  };

  const play = async () => {
    if (playing) return stopPcm();
    const m = mix();
    setPlaying(true);
    let t0 = 0;
    let ctxRef: AudioContext | null = null;
    const tick = () => {
      if (ctxRef) setHead(ctxRef.currentTime - t0);
      raf.current = requestAnimationFrame(tick);
    };
    await playPcm(m.audio, m.sampleRate, (s, c) => {
      t0 = s;
      ctxRef = c;
      tick();
    });
    cancelAnimationFrame(raf.current);
    setPlaying(false);
    setHead(0);
  };

  const srt = () =>
    toSrt(
      lines.map((l, i) => ({
        text: l.text,
        start: spans[i]!.start,
        end: spans[i]!.end,
      })),
    );

  const voiceSelect = (l: Line) => (
    <select
      aria-label="Voice for this line"
      value={l.voice}
      onChange={(e) => update(l.id, { voice: e.target.value })}
    >
      {[...new Set(pool.map((v) => v.modelName))].map((m) => (
        <optgroup key={m} label={m}>
          {pool
            .filter((v) => v.modelName === m)
            .map((v) => (
              <option
                key={`${v.modelId}/${v.voiceId}`}
                value={`${v.modelId}/${v.voiceId}`}
              >
                {v.voiceName} · {v.language}
              </option>
            ))}
        </optgroup>
      ))}
    </select>
  );

  const scale = useMemo(() => (total > 0 ? 100 / total : 0), [total]);

  return (
    <div className="task">
      <label className="check">
        <input
          type="checkbox"
          checked={commercialOnly}
          onChange={(e) => setCommercialOnly(e.target.checked)}
        />
        Commercial-use voices only
      </label>
      <ol
        style={{
          listStyle: "none",
          padding: 0,
          display: "grid",
          gap: 10,
          marginTop: 12,
        }}
      >
        {lines.map((l, i) => (
          <li key={l.id} className="tile">
            <div
              style={{
                display: "grid",
                gap: 8,
                gridTemplateColumns: "minmax(0, 1fr)",
              }}
            >
              <textarea
                rows={2}
                value={l.text}
                aria-label={`Line ${i + 1} text`}
                maxLength={1000}
                onChange={(e) => update(l.id, { text: e.target.value })}
                style={{
                  background: "var(--bg-sunken)",
                  border: "1px solid var(--line)",
                  borderRadius: 10,
                  padding: 8,
                  color: "var(--text)",
                }}
              />
              <div className="row-fx">
                {voiceSelect(l)}
                <label className="row-fx" style={{ gap: 6 }}>
                  Pause after
                  <input
                    type="number"
                    min={0}
                    max={10}
                    step={0.1}
                    value={l.pause}
                    onChange={(e) =>
                      update(l.id, {
                        pause: Math.max(
                          0,
                          Math.min(10, Number(e.target.value) || 0),
                        ),
                      })
                    }
                    style={{
                      width: 70,
                      background: "var(--bg-raised)",
                      border: "1px solid var(--line)",
                      borderRadius: 10,
                      padding: "6px 8px",
                      color: "var(--text)",
                    }}
                  />{" "}
                  s
                </label>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => move(i, -1)}
                  disabled={i === 0}
                  aria-label={`Move line ${i + 1} up`}
                >
                  ↑
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => move(i, 1)}
                  disabled={i === lines.length - 1}
                  aria-label={`Move line ${i + 1} down`}
                >
                  ↓
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() =>
                    setLines((ls) => ls.filter((x) => x.id !== l.id))
                  }
                  disabled={lines.length === 1}
                  aria-label={`Remove line ${i + 1}`}
                >
                  Remove
                </button>
                <span className="note" style={{ margin: 0 }}>
                  {made[l.id]?.key === keyOf(l)
                    ? `${timed[i]!.seconds.toFixed(1)} s`
                    : "not generated"}
                </span>
              </div>
            </div>
          </li>
        ))}
      </ol>
      <button
        type="button"
        className="btn btn-secondary"
        style={{ marginTop: 10 }}
        onClick={() =>
          setLines((ls) => [...ls, newLine(ls[ls.length - 1]?.voice ?? first)])
        }
      >
        + Add a line
      </button>

      <div style={{ marginTop: 20 }}>
        <div
          role="img"
          aria-label={`Timeline, ${mmss(total)} long, ${lines.length} lines`}
          style={{
            position: "relative",
            height: 44,
            background: "var(--bg-sunken)",
            borderRadius: 10,
            overflow: "hidden",
          }}
        >
          {ready &&
            lines.map((l, i) => (
              <div
                key={l.id}
                title={l.text}
                style={{
                  position: "absolute",
                  top: 6,
                  bottom: 6,
                  left: `${spans[i]!.start * scale}%`,
                  width: `${Math.max(0.5, (spans[i]!.end - spans[i]!.start) * scale)}%`,
                  background: "var(--accent)",
                  opacity: 0.75,
                  borderRadius: 6,
                }}
              />
            ))}
          {playing && (
            <div
              style={{
                position: "absolute",
                top: 0,
                bottom: 0,
                left: `${head * scale}%`,
                width: 2,
                background: "var(--text)",
              }}
            />
          )}
        </div>
        <p className="note">
          {ready
            ? `${mmss(total)} in total`
            : "Generate the lines to see the timeline."}
        </p>
      </div>

      <div className="inline-link-row">
        {running ? (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => abort.current?.abort()}
          >
            Stop
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => void generate()}
            disabled={lines.every((l) => !l.text.trim()) || ready}
          >
            Generate
          </button>
        )}
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => void play()}
          disabled={!ready}
        >
          {playing ? "Stop" : "Play all"}
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          disabled={!ready}
          onClick={() =>
            saveBytes(
              encodeWav(mix().audio, RATE),
              "voice-over.wav",
              "audio/wav",
            )
          }
        >
          Download WAV
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          disabled={!ready}
          onClick={async () => {
            const { encodeMp3 } = await import("../../core/audio/mp3");
            saveBytes(
              await encodeMp3(mix().audio, RATE),
              "voice-over.mp3",
              "audio/mpeg",
            );
          }}
        >
          Download MP3
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          disabled={!ready}
          onClick={() =>
            saveBytes(
              new TextEncoder().encode(srt()),
              "voice-over.srt",
              "application/x-subrip",
            )
          }
        >
          Download timing (SRT)
        </button>
      </div>
      <p className="note" role="status">
        {msg ||
          "Lines are read one after another. Empty lines are skipped. Nothing leaves this device."}
      </p>
    </div>
  );
}
