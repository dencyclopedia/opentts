import { useEffect, useMemo, useRef, useState } from "react";
import {
  applyRobot,
  NO_EFFECTS,
  type RobotEffects,
} from "../../core/audio/effects";
import { encodeWav } from "../../core/audio/wav";
import { openSynth, type Synth } from "../../tool/synth";
import { RECIPES } from "../../content/robot-recipes";
import {
  mmss,
  peaksOf,
  playPcm,
  saveBytes,
  stopPcm,
  unlockAudio,
} from "./util";

export interface RobotVoice {
  id: string;
  name: string;
}

const PRESETS = RECIPES;

/** Robot voice lab (docs/DESIGN.md §6.6): eSpeak NG speech, then effects on the waveform. */
export default function Robot({ voices }: { voices: RobotVoice[] }) {
  const [text, setText] = useState("Greetings, human. I am a robot.");
  const [voice, setVoice] = useState(voices[0]!.id);
  const [rate, setRate] = useState(175);
  const [pitch, setPitch] = useState(50);
  const [fx, setFx] = useState<RobotEffects>(NO_EFFECTS);
  const [raw, setRaw] = useState<{ audio: Float32Array; rate: number } | null>(
    null,
  );
  const [state, setState] = useState<"idle" | "loading" | "speaking" | "error">(
    "idle",
  );
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [playing, setPlaying] = useState(false);
  const synth = useRef<Synth | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const raf = useRef(0);

  // A recipe card links here with ?recipe=<slug>: start with that recipe's exact settings.
  useEffect(() => {
    const slug = new URLSearchParams(window.location.search).get("recipe");
    const r = RECIPES.find((x) => x.slug === slug);
    if (!r) return;
    setRate(r.rate);
    setPitch(r.pitch);
    setFx({ ...NO_EFFECTS, ...r.fx });
    if (voices.some((v) => v.id === r.voice)) setVoice(r.voice);
  }, [voices]);

  useEffect(
    () => () => {
      synth.current?.close();
      stopPcm();
      cancelAnimationFrame(raf.current);
    },
    [],
  );

  const out = useMemo(
    () => (raw ? applyRobot(raw.audio, raw.rate, fx) : null),
    [raw, fx],
  );

  const draw = (progressFrac: number) => {
    const c = canvas.current;
    if (!c) return;
    const g = c.getContext("2d")!;
    const w = c.width;
    const h = c.height;
    g.clearRect(0, 0, w, h);
    const css = getComputedStyle(c);
    g.strokeStyle = css.getPropertyValue("--line") || "#888";
    g.beginPath();
    g.moveTo(0, h / 2);
    g.lineTo(w, h / 2);
    g.stroke();
    if (!out) return;
    const peaks = peaksOf(out, w / 2);
    g.fillStyle = css.getPropertyValue("--accent") || "#66f";
    peaks.forEach((p, i) => {
      const bh = Math.max(1, p * h * 0.9);
      g.fillRect(i * 2, (h - bh) / 2, 1.5, bh);
    });
    if (progressFrac > 0) {
      g.fillStyle = "rgba(255,255,255,0.8)";
      g.fillRect(progressFrac * w, 0, 2, h);
    }
  };
  useEffect(() => draw(0), [out]);

  const autoPlay = useRef(false);
  const speak = async () => {
    unlockAudio(); // inside the tap, before any await
    setError("");
    try {
      if (!synth.current) {
        setState("loading");
        synth.current = await openSynth("espeak-ng", {
          onProgress: (l, t) => setProgress(t ? l / t : 0),
        });
      }
      setState("speaking");
      const r = await synth.current.speak(voice, text, { rate, pitch });
      autoPlay.current = true; // Speak speaks: play as soon as the audio is ready
      setRaw({ audio: r.audio, rate: r.sampleRate });
      setState("idle");
    } catch (e) {
      setState("error");
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const play = async () => {
    if (!out || !raw) return;
    if (playing) return stopPcm();
    setPlaying(true);
    const total = out.length / raw.rate;
    let t0 = 0;
    const tick = (ctxTime: () => number) => {
      draw(Math.min(1, (ctxTime() - t0) / total));
      raf.current = requestAnimationFrame(() => tick(ctxTime));
    };
    await playPcm(out, raw.rate, (started, ctx) => {
      t0 = started;
      tick(() => ctx.currentTime);
    });
    cancelAnimationFrame(raf.current);
    setPlaying(false);
    draw(0);
  };

  useEffect(() => {
    if (autoPlay.current && out) {
      autoPlay.current = false;
      void play();
    }
  }, [out]);

  const set = (patch: Partial<RobotEffects>) =>
    setFx((f) => ({ ...f, ...patch }));
  const num = (
    label: string,
    v: number,
    min: number,
    max: number,
    step: number,
    on: (n: number) => void,
    unit = "",
  ) => (
    <label className="rb-ctl">
      <span>
        {label}:{" "}
        <b>
          {v}
          {unit}
        </b>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={v}
        onChange={(e) => on(Number(e.target.value))}
      />
    </label>
  );

  return (
    <div className="robot">
      <label style={{ display: "grid", gap: 4 }}>
        <span>Text</span>
        <textarea
          rows={3}
          maxLength={500}
          value={text}
          onChange={(e) => setText(e.target.value)}
          style={{
            background: "var(--bg-sunken)",
            border: "1px solid var(--line)",
            borderRadius: 10,
            padding: 10,
            color: "var(--text)",
          }}
        />
      </label>
      <div className="filterbar" style={{ position: "static", border: 0 }}>
        <label>
          Voice
          <select value={voice} onChange={(e) => setVoice(e.target.value)}>
            {voices.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Preset
          <select
            defaultValue=""
            onChange={(e) => {
              const p = PRESETS[Number(e.target.value)];
              if (!p) return;
              setRate(p.rate);
              setPitch(p.pitch);
              setFx({ ...NO_EFFECTS, ...p.fx });
            }}
          >
            <option value="" disabled>
              Choose…
            </option>
            {PRESETS.map((p, i) => (
              <option key={p.name} value={i}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="rb-grid">
        {num("Speed", rate, 80, 450, 5, setRate, " wpm")}
        {num("Pitch", pitch, 0, 99, 1, setPitch)}
        {num(
          "Ring modulation",
          fx.ringHz,
          0,
          400,
          5,
          (n) => set({ ringHz: n }),
          " Hz",
        )}
        {num("Bit depth", fx.bits, 2, 16, 1, (n) => set({ bits: n }), " bit")}
        {num("Sample hold", fx.hold, 1, 16, 1, (n) => set({ hold: n }), "×")}
        {num(
          "Echo delay",
          fx.echoSec,
          0,
          0.5,
          0.01,
          (n) => set({ echoSec: n }),
          " s",
        )}
        {num("Echo feedback", fx.echoFeedback, 0, 0.9, 0.05, (n) =>
          set({ echoFeedback: n }),
        )}
      </div>
      <canvas
        ref={canvas}
        width={800}
        height={120}
        role="img"
        aria-label={
          out && raw
            ? `Waveform of the robot voice, ${mmss(out.length / raw.rate)} long`
            : "Waveform appears here after you speak"
        }
        style={{
          width: "100%",
          height: 120,
          background: "var(--bg-sunken)",
          borderRadius: 10,
          marginBlock: 12,
          display: out ? "block" : "none",
        }}
      />
      <div className="inline-link-row" style={{ marginTop: 0 }}>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => void speak()}
          disabled={state === "loading" || state === "speaking" || !text.trim()}
        >
          {state === "loading"
            ? `Loading… ${Math.round(progress * 100)}%`
            : state === "speaking"
              ? "Speaking…"
              : raw
                ? "Speak again"
                : "Speak"}
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => void play()}
          disabled={!out}
        >
          {playing ? "Stop" : "Play with effects"}
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          disabled={!out || !raw}
          onClick={() =>
            out &&
            raw &&
            saveBytes(encodeWav(out, raw.rate), "robot-voice.wav", "audio/wav")
          }
        >
          Download WAV
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          disabled={!out || !raw}
          onClick={async () => {
            if (!out || !raw) return;
            const { encodeMp3 } = await import("../../core/audio/mp3");
            saveBytes(
              await encodeMp3(out, raw.rate),
              "robot-voice.mp3",
              "audio/mpeg",
            );
          }}
        >
          Download MP3
        </button>
      </div>
      <p className="note" role="status">
        {error
          ? `Error: ${error}`
          : "The effects change what you hear instantly; speaking again re-reads the text."}
      </p>
    </div>
  );
}
