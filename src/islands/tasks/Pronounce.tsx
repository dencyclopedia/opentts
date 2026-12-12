import { useEffect, useRef, useState } from "react";
import { loadEspeakPhonemizer } from "../../engines/espeak";
import { openSynth, type Synth } from "../../tool/synth";
import { playPcm, stopPcm, unlockAudio } from "./util";

export interface PronVoice {
  /** eSpeak voice id, e.g. "en-gb". */
  id: string;
  /** Base language, e.g. "en". */
  lang: string;
  label: string;
  /** Language name, e.g. "English". */
  langName: string;
  accent: string | null;
}

interface Row {
  voice: PronVoice;
  ipa: string;
}

/** Pronunciation lab (docs/DESIGN.md §6.8): IPA from the phonemizer, speech from eSpeak NG. */
export default function Pronounce({ voices }: { voices: PronVoice[] }) {
  const langs = [...new Map(voices.map((v) => [v.lang, v.langName])).entries()];
  const [lang, setLang] = useState("en");
  const [word, setWord] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const synth = useRef<Synth | null>(null);
  const phon = useRef<Awaited<ReturnType<typeof loadEspeakPhonemizer>> | null>(
    null,
  );
  const last = useRef<{ id: string; speed: "normal" | "slow" } | null>(null);

  useEffect(
    () => () => {
      synth.current?.close();
      stopPcm();
    },
    [],
  );

  const chosen = voices.filter((v) => v.lang === lang);

  const lookup = async () => {
    const w = word.trim();
    if (!w) return;
    setError("");
    setBusy("ipa");
    try {
      phon.current ??= await loadEspeakPhonemizer();
      const out: Row[] = [];
      for (const v of chosen) {
        const parts = await phon.current(w, v.id);
        out.push({ voice: v, ipa: parts.join(" ") });
      }
      setRows(out);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
    setBusy(null);
  };

  const say = async (v: PronVoice, speed: "normal" | "slow") => {
    const w = word.trim();
    if (!w) return;
    unlockAudio(); // inside the tap, before any await
    setError("");
    setBusy(`${v.id}:${speed}`);
    try {
      synth.current ??= await openSynth("espeak-ng");
      const r = await synth.current.speak(v.id, w, {
        rate: speed === "slow" ? 90 : 160,
        pitch: 50,
      });
      last.current = { id: v.id, speed };
      setBusy(null);
      await playPcm(r.audio, r.sampleRate);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setBusy(null);
    }
  };

  return (
    <div className="task">
      <form
        className="filterbar"
        style={{ position: "static", border: 0 }}
        onSubmit={(e) => {
          e.preventDefault();
          void lookup();
        }}
      >
        <label style={{ flex: "1 1 240px" }}>
          Word or short phrase
          <input
            type="text"
            value={word}
            maxLength={80}
            onChange={(e) => setWord(e.target.value)}
            placeholder="e.g. quinoa"
            style={{
              background: "var(--bg-raised)",
              border: "1px solid var(--line)",
              borderRadius: 10,
              padding: "8px 10px",
              color: "var(--text)",
              minHeight: 40,
              fontSize: "1.125rem",
            }}
          />
        </label>
        <label>
          Language
          <select
            value={lang}
            onChange={(e) => {
              setLang(e.target.value);
              setRows([]);
            }}
          >
            {langs.map(([code, name]) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          className="btn btn-primary"
          disabled={!word.trim() || busy === "ipa"}
        >
          {busy === "ipa" ? "Looking up…" : "Show pronunciation"}
        </button>
      </form>
      <div className="tile-grid" style={{ marginTop: 16 }}>
        {(rows.length ? rows : chosen.map((v) => ({ voice: v, ipa: "" }))).map(
          ({ voice, ipa }) => (
            <div className="tile" key={voice.id}>
              <p className="tile__name">{voice.accent ?? voice.label}</p>
              <p className="tile__meta">eSpeak NG · {voice.label}</p>
              <p
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "1.5rem",
                  minHeight: "2em",
                }}
                aria-live="polite"
              >
                {ipa ? `/${ipa}/` : "–"}
              </p>
              <div className="row-fx">
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={!word.trim() || busy !== null}
                  onClick={() => void say(voice, "normal")}
                >
                  {busy === `${voice.id}:normal` ? "…" : "▶ Normal"}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={!word.trim() || busy !== null}
                  onClick={() => void say(voice, "slow")}
                >
                  {busy === `${voice.id}:slow` ? "…" : "▶ Slow"}
                </button>
              </div>
            </div>
          ),
        )}
      </div>
      <p className="note" role="status">
        {error
          ? `Error: ${error}`
          : "The first lookup downloads a small phonemizer (about 11 MB), then it works offline. The voice is a formant synthesiser: it shows the sounds, it does not sound like a person."}
      </p>
    </div>
  );
}
