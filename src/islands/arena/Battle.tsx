import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { voiceColor, type Theme } from "../../design/voiceColor";

export interface BattleClip {
  /** Language code, e.g. "en". */
  l: string;
  /** Sentence number (the same sentence is read by every voice). */
  n: number;
  /** Model id. */
  m: string;
  /** Voice id. */
  v: string;
  /** Media path below /models/. */
  f: string;
}
export interface BattleNames {
  models: Record<string, { name: string; family: string }>;
  voices: Record<string, string>;
  /** language code -> label */
  languages: Record<string, string>;
  /** `${lang}.${n}` -> sentence */
  texts: Record<string, string>;
}

type Choice = "a" | "b" | "tie" | "bad";
const SITE_KEY = import.meta.env.PUBLIC_TURNSTILE_SITE_KEY as
  string | undefined;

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

interface Pair {
  a: BattleClip;
  b: BattleClip;
  lang: string;
  n: number;
}

/** Blind battle between two pre-rendered clips of the same sentence (docs/DESIGN.md §6.4). */
export default function Battle({
  clips,
  names,
}: {
  clips: BattleClip[];
  names: BattleNames;
}) {
  const langs = useMemo(() => [...new Set(clips.map((c) => c.l))], [clips]);
  const [lang, setLang] = useState(langs.includes("en") ? "en" : langs[0]!);
  const [pair, setPair] = useState<Pair | null>(null);
  const [played, setPlayed] = useState({ a: false, b: false });
  const [playing, setPlaying] = useState<"a" | "b" | null>(null);
  const [result, setResult] = useState<{
    choice: Choice;
    status: "sent" | "local" | "failed" | "duplicate";
  } | null>(null);
  const [theme, setTheme] = useState<Theme>("dark");
  const [token, setToken] = useState<string | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const session = useRef(randomToken());
  const widget = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);

  const draw = useCallback(
    (l: string) => {
      const byN = new Map<number, BattleClip[]>();
      for (const c of clips)
        if (c.l === l) byN.set(c.n, [...(byN.get(c.n) ?? []), c]);
      const options = [...byN.entries()].filter(
        ([, cs]) => new Set(cs.map((c) => c.m)).size > 1,
      );
      if (!options.length) return setPair(null);
      const [n, cs] = pick(options);
      const a = pick(cs);
      const b = pick(cs.filter((c) => c.m !== a.m));
      audio.current?.pause();
      setPlaying(null);
      setPlayed({ a: false, b: false });
      setResult(null);
      setPair(
        Math.random() < 0.5 ? { a, b, lang: l, n } : { a: b, b: a, lang: l, n },
      );
    },
    [clips],
  );

  useEffect(() => draw(lang), [lang, draw]);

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

  // Turnstile (only when a site key is set): the token is requested once, reset after each vote.
  useEffect(() => {
    if (!SITE_KEY) return;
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
  }, []);

  const play = (side: "a" | "b") => {
    if (!pair) return;
    const clip = pair[side];
    audio.current?.pause();
    if (playing === side) return setPlaying(null);
    const el = new Audio(`/models/${clip.f}`);
    audio.current = el;
    setPlaying(side);
    el.addEventListener("ended", () => {
      setPlaying(null);
      setPlayed((p) => ({ ...p, [side]: true }));
    });
    el.addEventListener("timeupdate", () => {
      if (el.currentTime >= 3)
        setPlayed((p) => (p[side] ? p : { ...p, [side]: true }));
    });
    void el.play();
  };

  const ready = played.a && played.b && !result;
  const vote = useCallback(
    async (choice: Choice) => {
      if (!pair || !ready) return;
      audio.current?.pause();
      setPlaying(null);
      if (choice === "tie" || choice === "bad" || !SITE_KEY || !token) {
        setResult({ choice, status: "local" });
        return;
      }
      const ids = [`${pair.a.m}.${pair.a.v}`, `${pair.b.m}.${pair.b.v}`].sort();
      const body = {
        pairId: `${pair.lang}.${pair.n}.${fnv(ids.join("|"))}${fnv(ids.join("~"))}`,
        sentenceId: `${pair.lang}.${pair.n}`,
        language: pair.lang,
        winner: choice,
        modelA: pair.a.m,
        modelB: pair.b.m,
        voiceA: pair.a.v,
        voiceB: pair.b.v,
        context: "arena-quick",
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
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "1") void vote("a");
      else if (e.key === "2") void vote("tie");
      else if (e.key === "3") void vote("bad");
      else if (e.key === "4") void vote("b");
      else if (e.key.toLowerCase() === "n") draw(lang);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [vote, draw, lang]);

  if (!pair)
    return (
      <p className="empty">
        No battle is possible in this language yet: it needs two models with a
        clip.
      </p>
    );

  const label = (c: BattleClip) =>
    `${names.voices[`${c.m}/${c.v}`] ?? c.v} (${names.models[c.m]?.name ?? c.m})`;
  const dot = (c: BattleClip) =>
    voiceColor(names.models[c.m]?.family ?? c.m, c.v, theme).core;
  const winner =
    result && (result.choice === "a" || result.choice === "b")
      ? pair[result.choice]
      : null;
  const sendable = !!SITE_KEY;

  return (
    <div className="battle">
      <div className="filterbar" style={{ position: "static" }}>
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
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => draw(lang)}
        >
          New battle (N)
        </button>
      </div>
      <p
        className="lead"
        style={{ margin: "16px 0", color: "var(--text-muted)" }}
      >
        “{names.texts[`${pair.lang}.${pair.n}`]}”
      </p>
      <div className="tile-grid">
        {(["a", "b"] as const).map((side) => {
          const c = pair[side];
          return (
            <div className="tile" key={side} data-side={side}>
              <p className="tile__name" style={{ fontSize: "1.25rem" }}>
                {result ? (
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
                onClick={() => play(side)}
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
      <div ref={widget} />
      <p className="note" aria-live="polite">
        {!result
          ? ready
            ? "Pick one."
            : "Listen to both (3 seconds each is enough) to enable voting."
          : result.status === "sent"
            ? `Vote recorded${winner ? `: +1 for ${label(winner)}` : ""}. Thank you.`
            : result.status === "duplicate"
              ? "You already voted on this pair."
              : result.status === "failed"
                ? "The vote could not be sent. Nothing was stored."
                : result.choice === "tie" || result.choice === "bad"
                  ? "Revealed. Ties and “both bad” are not counted."
                  : sendable
                    ? "Revealed. The check that lets us accept votes did not finish, so this vote was not counted."
                    : "Revealed. Voting is not open yet: this vote was not counted."}
      </p>
    </div>
  );
}
