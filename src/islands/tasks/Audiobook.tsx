import { useEffect, useMemo, useRef, useState } from "react";
import { parseEpub, splitChapters, type Book } from "../../core/epub";
import { jobDeletePrefix, jobGet, jobPut } from "../../core/jobs-db";
import { openSynth, type Synth } from "../../tool/synth";
import type { TaskVoice } from "./types";
import { mmss, saveBytes } from "./util";

interface Stored {
  mp3: Uint8Array;
  seconds: number;
}
type Status = "pending" | "working" | "done" | "error";

const hash = (s: string) => {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++)
    h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(16);
};
const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "chapter";

/** Audiobook maker (docs/DESIGN.md §6.9): chapters in, one MP3 per chapter out, resumable. */
export default function Audiobook({ voices }: { voices: TaskVoice[] }) {
  const [commercialOnly, setCommercialOnly] = useState(true);
  const pool = voices.filter((v) => !commercialOnly || v.commercial);
  const [pick, setPick] = useState(`${pool[0]?.modelId}/${pool[0]?.voiceId}`);
  const [book, setBook] = useState<Book | null>(null);
  const [paste, setPaste] = useState("");
  const [chosen, setChosen] = useState<Set<string>>(new Set());
  const [status, setStatus] = useState<Record<string, Status>>({});
  const [info, setInfo] = useState<Record<string, number>>({});
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");
  const [loadPct, setLoadPct] = useState<number | null>(null);
  const abort = useRef<AbortController | null>(null);
  const synth = useRef<Synth | null>(null);

  const voice =
    voices.find((v) => `${v.modelId}/${v.voiceId}` === pick) ?? pool[0];
  const bookKey =
    book && voice
      ? `${hash(book.title + book.chapters.map((c) => c.text.length).join(","))}/${voice.modelId}/${voice.voiceId}`
      : "";

  useEffect(
    () => () => {
      abort.current?.abort();
      synth.current?.close();
    },
    [],
  );

  // Which chapters of this book and voice were finished before (stored on this device)?
  useEffect(() => {
    if (!book || !bookKey) return;
    let live = true;
    void (async () => {
      const st: Record<string, Status> = {};
      const sec: Record<string, number> = {};
      for (const c of book.chapters) {
        const s = await jobGet<Stored>(`${bookKey}/${c.id}`).catch(
          () => undefined,
        );
        if (s) {
          st[c.id] = "done";
          sec[c.id] = s.seconds;
        }
      }
      if (live) {
        setStatus(st);
        setInfo(sec);
      }
    })();
    return () => {
      live = false;
    };
  }, [book, bookKey]);

  const load = (b: Book) => {
    setBook(b);
    setChosen(new Set(b.chapters.map((c) => c.id)));
    setError("");
  };
  const onFile = async (f: File) => {
    try {
      if (/\.epub$/i.test(f.name))
        load(parseEpub(new Uint8Array(await f.arrayBuffer())));
      else load(splitChapters(await f.text(), f.name.replace(/\.[^.]+$/, "")));
    } catch (e) {
      setError(e instanceof Error ? e.message : "This file could not be read.");
    }
  };

  const run = async () => {
    if (!book || !voice) return;
    setRunning(true);
    setError("");
    const ac = new AbortController();
    abort.current = ac;
    try {
      if (!synth.current || synth.current.modelId !== voice.modelId) {
        synth.current?.close();
        setLoadPct(0);
        synth.current = await openSynth(voice.modelId, {
          voiceId: voice.voiceId,
          onProgress: (l, t) => setLoadPct(t ? l / t : 0),
          signal: ac.signal,
        });
        setLoadPct(null);
      }
      for (const c of book.chapters) {
        if (!chosen.has(c.id) || status[c.id] === "done") continue;
        if (ac.signal.aborted) break;
        setStatus((s) => ({ ...s, [c.id]: "working" }));
        try {
          const r = await synth.current.speak(
            voice.voiceId,
            c.text,
            {},
            ac.signal,
          );
          if (ac.signal.aborted) {
            setStatus((s) => ({ ...s, [c.id]: "pending" }));
            break;
          }
          const { encodeMp3 } = await import("../../core/audio/mp3");
          const mp3 = await encodeMp3(r.audio, r.sampleRate);
          const seconds = r.audio.length / r.sampleRate;
          await jobPut(`${bookKey}/${c.id}`, { mp3, seconds } satisfies Stored);
          setStatus((s) => ({ ...s, [c.id]: "done" }));
          setInfo((s) => ({ ...s, [c.id]: seconds }));
        } catch (e) {
          setStatus((s) => ({ ...s, [c.id]: "error" }));
          setError(e instanceof Error ? e.message : String(e));
          break;
        }
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setLoadPct(null);
    }
    setRunning(false);
  };

  const save = async (id: string, index: number) => {
    const s = await jobGet<Stored>(`${bookKey}/${id}`);
    if (!s) return;
    const title = book!.chapters[index]!.title;
    saveBytes(
      s.mp3,
      `${String(index + 1).padStart(2, "0")}-${slug(title)}.mp3`,
      "audio/mpeg",
    );
  };

  const done = book
    ? book.chapters.filter((c) => status[c.id] === "done").length
    : 0;
  const totalSec = useMemo(
    () => Object.values(info).reduce((a, b) => a + b, 0),
    [info],
  );

  return (
    <div className="task">
      {!book ? (
        <div>
          <label className="btn btn-secondary" style={{ cursor: "pointer" }}>
            Choose an EPUB or text file
            <input
              type="file"
              accept=".epub,.txt,text/plain,application/epub+zip"
              hidden
              onChange={(e) =>
                e.target.files?.[0] && void onFile(e.target.files[0])
              }
            />
          </label>
          <p className="note">
            Or paste text (chapters are found at lines such as “Chapter 2”):
          </p>
          <textarea
            rows={6}
            value={paste}
            onChange={(e) => setPaste(e.target.value)}
            style={{
              width: "100%",
              background: "var(--bg-sunken)",
              border: "1px solid var(--line)",
              borderRadius: 10,
              padding: 10,
              color: "var(--text)",
            }}
            aria-label="Text to turn into an audiobook"
          />
          <button
            type="button"
            className="btn btn-primary"
            style={{ marginTop: 8 }}
            disabled={paste.trim().length < 20}
            onClick={() => load(splitChapters(paste, "Pasted text"))}
          >
            Use this text
          </button>
          {error && (
            <p className="note" role="alert" style={{ color: "var(--bad)" }}>
              {error}
            </p>
          )}
        </div>
      ) : (
        <div>
          <div
            className="filterbar"
            style={{ position: "static", border: 0, padding: 0 }}
          >
            <label>
              Voice
              <select
                value={`${voice?.modelId}/${voice?.voiceId}`}
                onChange={(e) => setPick(e.target.value)}
                disabled={running}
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
            </label>
            <label className="check">
              <input
                type="checkbox"
                checked={commercialOnly}
                onChange={(e) => setCommercialOnly(e.target.checked)}
                disabled={running}
              />
              Commercial-use voices only
            </label>
          </div>
          <h3 style={{ fontWeight: 600, marginTop: 16 }}>{book.title}</h3>
          <ol
            className="bookshelf"
            style={{
              listStyle: "none",
              padding: 0,
              marginTop: 8,
              display: "grid",
              gap: 8,
            }}
          >
            {book.chapters.map((c, i) => (
              <li
                key={c.id}
                className="tile"
                style={{
                  display: "flex",
                  gap: 12,
                  alignItems: "center",
                  flexWrap: "wrap",
                }}
              >
                <label className="check" style={{ flex: "1 1 220px" }}>
                  <input
                    type="checkbox"
                    checked={chosen.has(c.id)}
                    disabled={running}
                    onChange={(e) =>
                      setChosen((s) => {
                        const n = new Set(s);
                        if (e.target.checked) n.add(c.id);
                        else n.delete(c.id);
                        return n;
                      })
                    }
                  />
                  <span>
                    {i + 1}. {c.title}{" "}
                    <span className="note">
                      ({c.text.length.toLocaleString()} characters)
                    </span>
                  </span>
                </label>
                <span aria-live="polite" className="note" style={{ margin: 0 }}>
                  {status[c.id] === "working"
                    ? "Generating…"
                    : status[c.id] === "done"
                      ? `Done · ${mmss(info[c.id] ?? 0)}`
                      : status[c.id] === "error"
                        ? "Failed"
                        : "Waiting"}
                </span>
                {status[c.id] === "done" && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => void save(c.id, i)}
                  >
                    Download MP3
                  </button>
                )}
              </li>
            ))}
          </ol>
          <div className="inline-link-row">
            {running ? (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => abort.current?.abort()}
              >
                Stop (finished chapters are kept)
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-primary"
                disabled={
                  !voice || ![...chosen].some((id) => status[id] !== "done")
                }
                onClick={() => void run()}
              >
                {done ? "Continue" : "Make the audiobook"}
              </button>
            )}
            {done > 1 && !running && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={async () => {
                  for (let i = 0; i < book.chapters.length; i++)
                    if (status[book.chapters[i]!.id] === "done")
                      await save(book.chapters[i]!.id, i);
                }}
              >
                Download all {done} MP3 files
              </button>
            )}
            <button
              type="button"
              className="btn btn-secondary"
              disabled={running}
              onClick={() => {
                void jobDeletePrefix(`${bookKey}/`).catch(() => undefined);
                setStatus({});
                setInfo({});
              }}
            >
              Forget saved chapters
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={running}
              onClick={() => {
                setBook(null);
                setStatus({});
                setInfo({});
              }}
            >
              Choose another file
            </button>
          </div>
          <p className="note" role="status">
            {loadPct !== null
              ? `Loading the model… ${Math.round(loadPct * 100)}%`
              : `${done} of ${book.chapters.length} chapters done${totalSec ? ` · ${mmss(totalSec)} of audio` : ""}. Finished chapters are kept on this device, so you can close the page and continue later.`}
          </p>
          {error && (
            <p className="note" role="alert" style={{ color: "var(--bad)" }}>
              {error}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
