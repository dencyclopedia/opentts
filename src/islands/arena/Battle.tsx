import { TURNSTILE_SITE_KEY } from "../../site.config";
import { track } from "../../core/events";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { voiceColor, type Theme } from "../../design/voiceColor";
import { openSynth } from "../../tool/synth";
import { playPcm, stopPcm } from "../tasks/util";

export interface BattleClip {
  l: string; // language
  n: number; // sentence number
  m: string; // model id
  v: string; // voice id
  f: string; // media path below /models/
}
export interface VoiceOption {
  m: string;
  v: string;
  label: string;
  family: string;
  /** Download size of the model in bytes, for the "Your text" cost line. */
  bytes: number;
  languages: string[];
}
export interface BattleNames {
  models: Record<string, { name: string; family: string }>;
  voices: Record<string, string>;
  languages: Record<string, string>;
  /** `${lang}.${n}` -> sentence */
  texts: Record<string, string>;
}

type Choice = "a" | "b" | "tie" | "bad";
type Mode = "quick" | "own" | "side";
type Source =
  | { kind: "url"; url: string }
  | { kind: "pcm"; audio: Float32Array; rate: number };
interface Side {
  m: string;
  v: string;
  src: Source;
}
interface Pair {
  a: Side;
  b: Side;
  lang: string;
  /** Quick battles only: the sentence, for the vote. */
  sentenceId: string | null;
  context: "arena-quick" | "arena-own" | "side";
  textLen: string | null;
}

const SITE_KEY =
  (import.meta.env.PUBLIC_TURNSTILE_SITE_KEY as string | undefined) ||
  TURNSTILE_SITE_KEY;

function fnv(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}
const randomToken = () => {
  const b = crypto.getRandomValues(new Uint8Array(16));
  return [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
};
const pick = <T,>(xs: T[]): T => xs[Math.floor(Math.random() * xs.length)]!;
const bucket = (n: number) =>
  n <= 40 ? "xs" : n <= 120 ? "s" : n <= 300 ? "m" : n <= 600 ? "l" : "xl";
const mb = (b: number) => `${Math.round(b / 1e6)} MB`;

/**
 * Arena battle (docs/DESIGN.md §6.4). Three modes: Quick battle (recorded clips, counted), Your text
 * (generated in this browser, counted), Side by side (chosen voices, not counted). Identities are shown
 * only after a vote. Votes for A, B and "own text" go to /api/vote; ties and "both bad" stay local.
 */
export default function Battle({
  clips,
  names,
  options,
  minVotes,
}: {
  clips: BattleClip[];
  names: BattleNames;
  options: VoiceOption[];
  minVotes: number;
}) {
  const [mode, setMode] = useState<Mode>("quick");
  const langs = useMemo(() => [...new Set(clips.map((c) => c.l))], [clips]);
  const [lang, setLang] = useState(langs.includes("en") ? "en" : langs[0]!);
  const [pair, setPair] = useState<Pair | null>(null);
  const [played, setPlayed] = useState({ a: false, b: false });
  const [playing, setPlaying] = useState<"a" | "b" | null>(null);
  // The anchor ad hides while a clip plays (docs/ADS.md §2); a no-op while ads are off.
  useEffect(() => {
    document.body.dataset.audioPlaying = String(playing !== null);
    return () => {
      delete document.body.dataset.audioPlaying;
    };
  }, [playing]);
  const [result, setResult] = useState<{
    choice: Choice;
    status: "sent" | "local" | "failed" | "duplicate" | "unsent";
  } | null>(null);
  const [theme, setTheme] = useState<Theme>("dark");
  const [token, setToken] = useState<string | null>(null);
  const [total, setTotal] = useState<number | null>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  // "Your text" and "Side by side" inputs
  const [own, setOwn] = useState(
    "The quick brown fox jumps over the lazy dog, then sits down.",
  );
  const [ownA, setOwnA] = useState(
    options[0] ? `${options[0].m}/${options[0].v}` : "",
  );
  const [ownB, setOwnB] = useState(
    options[1] ? `${options[1].m}/${options[1].v}` : "",
  );
  const [sideN, setSideN] = useState(1);
  const audio = useRef<HTMLAudioElement | null>(null);
  const session = useRef(randomToken());
  const widget = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);

  const clipUrl = (m: string, v: string, l: string, n: number) =>
    clips.find((c) => c.m === m && c.v === v && c.l === l && c.n === n)?.f ??
    null;

  const quickPair = useCallback(
    (l: string) => {
      const byN = new Map<number, BattleClip[]>();
      for (const c of clips)
        if (c.l === l) byN.set(c.n, [...(byN.get(c.n) ?? []), c]);
      const opts = [...byN.entries()].filter(
        ([, cs]) => new Set(cs.map((c) => c.m)).size > 1,
      );
      if (!opts.length) return null;
      const [n, cs] = pick(opts);
      const a = pick(cs);
      const b = pick(cs.filter((c) => c.m !== a.m));
      const sa: Side = {
        m: a.m,
        v: a.v,
        src: { kind: "url", url: `/models/${a.f}` },
      };
      const sb: Side = {
        m: b.m,
        v: b.v,
        src: { kind: "url", url: `/models/${b.f}` },
      };
      const flip = Math.random() < 0.5;
      return {
        a: flip ? sb : sa,
        b: flip ? sa : sb,
        lang: l,
        sentenceId: `${l}.${n}`,
        context: "arena-quick" as const,
        textLen: null,
        n,
      };
    },
    [clips],
  );

  const resetRound = () => {
    audio.current?.pause();
    stopPcm();
    setPlaying(null);
    setPlayed({ a: false, b: false });
    setResult(null);
  };

  const draw = useCallback(
    (l: string) => {
      resetRound();
      const p = quickPair(l);
      setPair(p);
      setMsg(
        p
          ? ""
          : "No battle is possible in this language yet: it needs two models with a clip.",
      );
    },
    [quickPair],
  );

  useEffect(() => {
    if (mode === "quick") draw(lang);
  }, [lang, mode, draw]);

  useEffect(() => {
    const read = () =>
      setTheme(
        document.documentElement.getAttribute("data-theme") === "light"
          ? "light"
          : "dark",
      );
    read();
    const mo = new MutationObserver(read);
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    return () => mo.disconnect();
  }, []);

  // Live counter: total votes from the stats endpoint, at most once a minute.
  useEffect(() => {
    let live = true;
    const load = () =>
      fetch("/api/stats/votes")
        .then((r) => (r.ok ? r.json() : null))
        .then((j: { cells?: { n: number }[] } | null) => {
          if (live && j?.cells) setTotal(j.cells.reduce((t, c) => t + c.n, 0));
        })
        .catch(() => undefined);
    void load();
    const t = setInterval(load, 60_000);
    return () => {
      live = false;
      clearInterval(t);
    };
  }, []);

  // Turnstile (only when a site key is set): loaded when the first clip is played, so a visitor
  // who only looks at the page makes no request to Cloudflare. The token is requested once and
  // reset after each vote.
  const listening = playing !== null || played.a || played.b;
  useEffect(() => {
    if (!SITE_KEY || !listening) return;
    const w = window as unknown as {
      turnstile?: {
        render: (el: HTMLElement, o: Record<string, unknown>) => string;
        reset: (id?: string) => void;
      };
    };
    const mount = () => {
      if (!w.turnstile || !widget.current || widgetId.current) return;
      widgetId.current = w.turnstile.render(widget.current, {
        sitekey: SITE_KEY,
        appearance: "interaction-only",
        callback: (t: string) => setToken(t),
        "expired-callback": () => setToken(null),
        "error-callback": () => setToken(null),
      });
    };
    if (w.turnstile) mount();
    else {
      const s = document.createElement("script");
      s.src =
        "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      s.async = true;
      s.onload = mount;
      document.head.append(s);
    }
  }, [listening]);

  const playSide = (side: "a" | "b") => {
    if (!pair) return;
    const src = pair[side].src;
    if (playing === side) {
      audio.current?.pause();
      stopPcm();
      return setPlaying(null);
    }
    audio.current?.pause();
    stopPcm();
    const done = () => {
      setPlaying(null);
      setPlayed((p) => ({ ...p, [side]: true }));
    };
    setPlaying(side);
    if (src.kind === "pcm") {
      void playPcm(src.audio, src.rate).then(done);
      setPlayed((p) => ({ ...p, [side]: true }));
      return;
    }
    const el = new Audio(src.url);
    audio.current = el;
    el.addEventListener("ended", done);
    el.addEventListener("timeupdate", () => {
      if (el.currentTime >= 3)
        setPlayed((p) => (p[side] ? p : { ...p, [side]: true }));
    });
    void el.play();
  };

  const makeOwn = async () => {
    const text = own.trim();
    if (!text || !ownA || !ownB || ownA === ownB) return;
    const [am, av] = ownA.split("/") as [string, string];
    const [bm, bv] = ownB.split("/") as [string, string];
    if (am === bm) return setMsg("Pick two different models.");
    setBusy(true);
    setMsg(`Making both clips on this device…`);
    try {
      const a = await openSynth(am, { voiceId: av });
      const ra = await a.speak(av, text);
      a.close();
      const b = await openSynth(bm, { voiceId: bv });
      const rb = await b.speak(bv, text);
      b.close();
      resetRound();
      setPair({
        a: {
          m: am,
          v: av,
          src: { kind: "pcm", audio: ra.audio, rate: ra.sampleRate },
        },
        b: {
          m: bm,
          v: bv,
          src: { kind: "pcm", audio: rb.audio, rate: rb.sampleRate },
        },
        lang: "en",
        sentenceId: null,
        context: "arena-own",
        textLen: bucket(text.length),
      });
      setMsg("");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    }
    setBusy(false);
  };

  const ready = !!pair && played.a && played.b && !result;
  const vote = useCallback(
    async (choice: Choice) => {
      if (!pair || !ready) return;
      audio.current?.pause();
      stopPcm();
      setPlaying(null);
      if (choice === "tie" || choice === "bad" || !SITE_KEY || !token) {
        return setResult({
          choice,
          status: choice === "tie" || choice === "bad" ? "local" : "unsent",
        });
      }
      const a = `${pair.a.m}.${pair.a.v}`;
      const b = `${pair.b.m}.${pair.b.v}`;
      const ids = [a, b].sort();
      const body = {
        pairId:
          pair.context === "arena-own"
            ? `own.${randomToken().slice(0, 20)}`
            : `${pair.lang}.${pair.sentenceId}.${fnv(ids.join("|"))}${fnv(ids.join("~"))}`,
        sentenceId: pair.sentenceId,
        language: pair.lang,
        winner: choice,
        modelA: pair.a.m,
        modelB: pair.b.m,
        voiceA: pair.a.v,
        voiceB: pair.b.v,
        context: pair.context,
        textLenBucket: pair.textLen,
        session: session.current,
        turnstileToken: token,
      };
      try {
        const res = await fetch("/api/vote", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(body),
        });
        setResult({
          choice,
          status:
            res.status === 201
              ? "sent"
              : res.status === 409
                ? "duplicate"
                : "failed",
        });
        if (res.status === 201) {
          setTotal((t) => (t ?? 0) + 1);
          track({ name: "vote" });
        }
      } catch {
        setResult({ choice, status: "failed" });
      }
      setToken(null);
      const w = window as unknown as {
        turnstile?: { reset: (id?: string) => void };
      };
      if (widgetId.current) w.turnstile?.reset(widgetId.current);
    },
    [pair, ready, token],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest("input,select,textarea")) return;
      if (e.metaKey || e.ctrlKey || e.altKey || mode === "side") return;
      if (e.key === "1") void vote("a");
      else if (e.key === "2") void vote("tie");
      else if (e.key === "3") void vote("bad");
      else if (e.key === "4") void vote("b");
      else if (e.key.toLowerCase() === "n" && mode === "quick") draw(lang);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [vote, draw, lang, mode]);

  // Side by side: voices with a clip in the chosen language and sentence.
  const sideOptions = useMemo(
    () => options.filter((o) => clipUrl(o.m, o.v, lang, sideN) !== null),
    [options, lang, sideN, clips],
  );
  const [sA, setSA] = useState("");
  const [sB, setSB] = useState("");
  const sidePair = (): Pair | null => {
    const a = sideOptions.find((o) => `${o.m}/${o.v}` === sA);
    const b = sideOptions.find((o) => `${o.m}/${o.v}` === sB);
    if (!a || !b || a.m === b.m) return null;
    return {
      a: {
        m: a.m,
        v: a.v,
        src: { kind: "url", url: `/models/${clipUrl(a.m, a.v, lang, sideN)}` },
      },
      b: {
        m: b.m,
        v: b.v,
        src: { kind: "url", url: `/models/${clipUrl(b.m, b.v, lang, sideN)}` },
      },
      lang,
      sentenceId: `${lang}.${sideN}`,
      context: "side",
      textLen: null,
    };
  };

  const label = (s: Side) =>
    `${names.voices[`${s.m}/${s.v}`] ?? s.v} (${names.models[s.m]?.name ?? s.m})`;
  const dot = (s: Side) =>
    voiceColor(names.models[s.m]?.family ?? s.m, s.v, theme).core;
  const winner =
    result && (result.choice === "a" || result.choice === "b") && pair
      ? pair[result.choice]
      : null;
  const voteOpen = mode !== "side";

  const setModeAndReset = (m: Mode) => {
    resetRound();
    setPair(null);
    setMsg("");
    setMode(m);
    if (m === "side") {
      const first = sideOptions[0];
      const second = sideOptions.find((o) => first && o.m !== first.m);
      setSA(first ? `${first.m}/${first.v}` : "");
      setSB(second ? `${second.m}/${second.v}` : "");
    }
  };

  const showPair = mode === "side" ? sidePair() : pair;

  return (
    <div className="battle">
      <div
        role="tablist"
        aria-label="Battle mode"
        className="chips"
        style={{ marginBottom: 12 }}
      >
        {(
          [
            ["quick", "Quick battle"],
            ["own", "Your text"],
            ["side", "Side by side"],
          ] as [Mode, string][]
        ).map(([m, text]) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={mode === m}
            className={mode === m ? "btn btn-primary" : "btn btn-secondary"}
            onClick={() => setModeAndReset(m)}
          >
            {text}
          </button>
        ))}
      </div>

      <div
        className="filterbar"
        style={{ position: "static", alignItems: "center" }}
      >
        {mode !== "own" && (
          <label>
            Language
            <select value={lang} onChange={(e) => setLang(e.target.value)}>
              {langs.map((l) => (
                <option key={l} value={l}>
                  {names.languages[l] ?? l}
                </option>
              ))}
            </select>
          </label>
        )}
        {mode === "quick" && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => draw(lang)}
          >
            New battle (N)
          </button>
        )}
        <p className="note" style={{ margin: 0 }} aria-live="polite">
          {total === null
            ? ""
            : `${total.toLocaleString("en")} ${total === 1 ? "vote" : "votes"} so far`}
        </p>
      </div>

      {mode === "own" && (
        <form
          className="task"
          style={{ marginTop: 12 }}
          onSubmit={(e) => {
            e.preventDefault();
            void makeOwn();
          }}
        >
          <label style={{ display: "grid", gap: 4 }}>
            Your sentence (up to 300 characters; made on your device, never sent
            to us)
            <textarea
              rows={2}
              maxLength={300}
              value={own}
              onChange={(e) => setOwn(e.target.value)}
              style={{
                background: "var(--bg-sunken)",
                border: "1px solid var(--line)",
                borderRadius: 10,
                padding: 10,
                color: "var(--text)",
              }}
            />
          </label>
          <div
            className="filterbar"
            style={{ position: "static", padding: 0, border: 0 }}
          >
            <label>
              Voice A
              <select value={ownA} onChange={(e) => setOwnA(e.target.value)}>
                {options.map((o) => (
                  <option key={`${o.m}/${o.v}`} value={`${o.m}/${o.v}`}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Voice B
              <select value={ownB} onChange={(e) => setOwnB(e.target.value)}>
                {options.map((o) => (
                  <option key={`${o.m}/${o.v}`} value={`${o.m}/${o.v}`}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={busy || !own.trim() || ownA === ownB}
            >
              {busy ? "Making…" : "Make both clips"}
            </button>
          </div>
          <p className="note">
            Cost:{" "}
            {(() => {
              const a = options.find((o) => `${o.m}/${o.v}` === ownA);
              const b = options.find((o) => `${o.m}/${o.v}` === ownB);
              const models = new Set([a?.m, b?.m].filter(Boolean));
              const bytes = [...models].reduce(
                (t, m) => t + (options.find((o) => o.m === m)?.bytes ?? 0),
                0,
              );
              return `needs ${models.size} ${models.size === 1 ? "model" : "models"}, about ${mb(bytes)}, downloaded once and kept on this device.`;
            })()}
          </p>
        </form>
      )}

      {mode === "side" && (
        <div
          className="filterbar"
          style={{ position: "static", padding: 0, border: 0, marginTop: 12 }}
        >
          <label>
            Sentence
            <select
              value={sideN}
              onChange={(e) => setSideN(Number(e.target.value))}
            >
              {[1, 2, 3].map((n) => (
                <option key={n} value={n}>
                  Sentence {n}
                </option>
              ))}
            </select>
          </label>
          <label>
            Voice A
            <select value={sA} onChange={(e) => setSA(e.target.value)}>
              {sideOptions.map((o) => (
                <option key={`${o.m}/${o.v}`} value={`${o.m}/${o.v}`}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Voice B
            <select value={sB} onChange={(e) => setSB(e.target.value)}>
              {sideOptions.map((o) => (
                <option key={`${o.m}/${o.v}`} value={`${o.m}/${o.v}`}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
          <p className="note" role="status" style={{ margin: 0 }}>
            Not counted in the rankings: you can compare any two voices here.
          </p>
        </div>
      )}

      {showPair && (
        <>
          <p
            className="lead"
            style={{ margin: "16px 0", color: "var(--text-muted)" }}
          >
            {mode === "own"
              ? "Your sentence"
              : `“${names.texts[`${showPair.lang}.${showPair.sentenceId?.split(".").pop() ?? 1}`] ?? ""}”`}
          </p>
          <div className="tile-grid">
            {(["a", "b"] as const).map((side) => {
              const c = showPair[side];
              return (
                <div
                  className="tile"
                  key={`${side}-${c.m}-${c.v}`}
                  data-side={side}
                >
                  <p className="tile__name" style={{ fontSize: "1.25rem" }}>
                    {result || mode === "side" ? (
                      <>
                        <span aria-hidden="true" style={{ color: dot(c) }}>
                          ●{" "}
                        </span>
                        {label(c)}
                      </>
                    ) : (
                      `Voice ${side.toUpperCase()}`
                    )}
                  </p>
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ marginTop: 12 }}
                    aria-pressed={playing === side}
                    onClick={() => playSide(side)}
                  >
                    {playing === side
                      ? "Pause"
                      : played[side]
                        ? "Play again"
                        : "Play"}{" "}
                    {side.toUpperCase()}
                  </button>
                </div>
              );
            })}
          </div>
        </>
      )}

      {voteOpen && showPair && (
        <div
          role="group"
          aria-label="Your vote"
          className="inline-link-row"
          style={{ marginTop: 16 }}
        >
          {(
            [
              ["a", "1  A is better"],
              ["tie", "2  Tie"],
              ["bad", "3  Both bad"],
              ["b", "4  B is better"],
            ] as [Choice, string][]
          ).map(([k, text]) => (
            <button
              key={k}
              type="button"
              className="btn btn-secondary"
              disabled={!ready}
              onClick={() => void vote(k)}
            >
              {text}
            </button>
          ))}
        </div>
      )}
      <div ref={widget} />
      <p className="note" aria-live="polite">
        {msg && !showPair
          ? msg
          : !voteOpen
            ? "Pick any two voices and sentence to compare them. Nothing here is recorded."
            : !result
              ? ready
                ? "Pick one."
                : "Listen to both (3 seconds each is enough) to enable voting."
              : result.status === "sent"
                ? `Vote recorded${winner ? `: +1 for ${label(winner)}` : ""}. Thank you.`
                : result.status === "duplicate"
                  ? "You already voted on this pair."
                  : result.status === "failed"
                    ? "The vote could not be sent. Nothing was stored."
                    : result.status === "local"
                      ? "Revealed. Ties and “both bad” are not stored yet."
                      : SITE_KEY
                        ? "Revealed. The check that lets us accept votes did not finish, so this vote was not counted."
                        : "Revealed. Voting is not open yet: this vote was not counted."}
      </p>
      <p className="note">
        Ratings start at {minVotes} votes per model pair in a language.
      </p>
    </div>
  );
}
