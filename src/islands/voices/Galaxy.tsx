import { useEffect, useMemo, useRef, useState } from "react";
import { voiceColor, type Theme } from "../../design/voiceColor";
import { chooseRenderer, detectEnv } from "../../visual/logic";
import type { GalaxyHandle, Star } from "./galaxy3d";

export interface GalaxyPoint {
  /** Table row id this star links to. */
  id: string;
  family: string;
  modelId: string;
  modelName: string;
  voiceId: string;
  voiceName: string;
  label: string;
  pitch: number;
  wpm: number;
  accent: string | null;
  languages: string;
  licence: string;
  commercial: boolean;
  /** Model page anchor, e.g. /models/kokoro/#af_heart. */
  page: string | null;
  /** The home tool preset to this voice. */
  useHref: string;
}

const W = 720;
const H = 420;
const PAD = { l: 56, r: 16, t: 16, b: 44 };

/**
 * Voice Galaxy (docs/DESIGN.md §6.3). Desktop with WebGL2 gets the 3D map (lazy-loaded); everything else
 * gets the 2D scatter. Both are decoration on top of the full table below, which is the accessible version.
 * Filters dim non-matching stars; a click opens the voice card beside the map.
 */
export default function Galaxy({
  points,
  models,
}: {
  points: GalaxyPoint[];
  models: string[];
}) {
  const [theme, setTheme] = useState<Theme>("dark");
  const [visible, setVisible] = useState<Set<string> | null>(null);
  const [hover, setHover] = useState<GalaxyPoint | null>(null);
  const [picked, setPicked] = useState<GalaxyPoint | null>(null);
  const [is3D, setIs3D] = useState(false);
  const mount = useRef<HTMLDivElement>(null);
  const handle = useRef<GalaxyHandle | null>(null);
  const byId = useMemo(() => new Map(points.map((p) => [p.id, p])), [points]);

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
    const onFilter = (e: Event) =>
      setVisible(new Set((e as CustomEvent<string[]>).detail));
    document.addEventListener("voices:filter", onFilter);
    return () => {
      mo.disconnect();
      document.removeEventListener("voices:filter", onFilter);
    };
  }, []);

  // 3D only on desktop WebGL2 without reduced motion or data saver (docs/DESIGN.md §5.3).
  useEffect(() => {
    const env = detectEnv();
    const desktop = window.matchMedia("(min-width: 768px)").matches;
    if (!desktop || chooseRenderer(env) !== "webgl" || !mount.current) return;
    let cancelled = false;
    void (async () => {
      const { mountGalaxy3D } = await import("./galaxy3d");
      if (cancelled || !mount.current) return;
      const stars: Star[] = points.map((p) => {
        const layer = models.indexOf(p.modelId);
        return {
          id: p.id,
          dark: voiceColor(p.family, p.voiceId, "dark").core,
          light: voiceColor(p.family, p.voiceId, "light").core,
          ...place(p, layer, models.length, points),
        };
      });
      handle.current = mountGalaxy3D(
        mount.current,
        stars,
        document.documentElement.getAttribute("data-theme") === "light"
          ? "light"
          : "dark",
        {
          hover: (id) => setHover(id ? (byId.get(id) ?? null) : null),
          pick: (id) => setPicked(byId.get(id) ?? null),
          lost: () => {
            handle.current?.dispose();
            handle.current = null;
            setIs3D(false);
          },
        },
      );
      setIs3D(true);
    })();
    return () => {
      cancelled = true;
      handle.current?.dispose();
      handle.current = null;
    };
  }, [points, models, byId]);

  useEffect(() => {
    handle.current?.setFilter(visible);
  }, [visible]);
  useEffect(() => {
    handle.current?.setTheme(theme);
  }, [theme]);

  const scale = useMemo(() => {
    const px = points.map((p) => p.pitch);
    const py = points.map((p) => p.wpm);
    const x0 = Math.floor(Math.min(...px) / 20) * 20;
    const x1 = Math.ceil(Math.max(...px) / 20) * 20;
    const y0 = Math.floor(Math.min(...py) / 20) * 20;
    const y1 = Math.ceil(Math.max(...py) / 20) * 20;
    const x = (v: number) =>
      PAD.l + ((v - x0) / (x1 - x0 || 1)) * (W - PAD.l - PAD.r);
    const y = (v: number) =>
      H - PAD.b - ((v - y0) / (y1 - y0 || 1)) * (H - PAD.t - PAD.b);
    const ticks = (a: number, b: number) => {
      const out: number[] = [];
      for (let v = a; v <= b; v += 40) out.push(v);
      return out;
    };
    return { x, y, xs: ticks(x0, x1), ys: ticks(y0, y1) };
  }, [points]);
  const { x, y, xs, ys } = scale;
  const active = picked ?? hover;

  return (
    <div className="galaxy" style={{ display: "grid", gap: 12 }}>
      <div
        ref={mount}
        className="galaxy__3d"
        style={{ display: is3D ? "block" : "none" }}
      />
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="group"
        aria-label="Voice map: median pitch against speaking rate. The table below lists the same voices."
        aria-hidden={is3D ? true : undefined}
        style={{
          width: "100%",
          height: "auto",
          display: is3D ? "none" : "block",
        }}
      >
        {xs.map((v) => (
          <g key={`x${v}`}>
            <line
              x1={x(v)}
              x2={x(v)}
              y1={PAD.t}
              y2={H - PAD.b}
              stroke="var(--line)"
            />
            <text
              x={x(v)}
              y={H - PAD.b + 16}
              textAnchor="middle"
              fontSize="11"
              fill="var(--text-muted)"
            >
              {v}
            </text>
          </g>
        ))}
        {ys.map((v) => (
          <g key={`y${v}`}>
            <line
              x1={PAD.l}
              x2={W - PAD.r}
              y1={y(v)}
              y2={y(v)}
              stroke="var(--line)"
            />
            <text
              x={PAD.l - 8}
              y={y(v) + 4}
              textAnchor="end"
              fontSize="11"
              fill="var(--text-muted)"
            >
              {v}
            </text>
          </g>
        ))}
        <text
          x={(PAD.l + W - PAD.r) / 2}
          y={H - 6}
          textAnchor="middle"
          fontSize="12"
          fill="var(--text-muted)"
        >
          Median pitch (Hz)
        </text>
        <text
          transform={`translate(14 ${(PAD.t + H - PAD.b) / 2}) rotate(-90)`}
          textAnchor="middle"
          fontSize="12"
          fill="var(--text-muted)"
        >
          Words per minute
        </text>
        {points.map((p) => {
          const on = !visible || visible.has(p.id);
          const c = voiceColor(p.family, p.voiceId, theme).core;
          return (
            <circle
              key={p.id}
              cx={x(p.pitch)}
              cy={y(p.wpm)}
              r={active?.id === p.id ? 8 : 5}
              fill={c}
              opacity={on ? 0.9 : 0.12}
              style={{ cursor: "pointer", transition: "opacity .2s" }}
              onMouseEnter={() => setHover(p)}
              onMouseLeave={() => setHover(null)}
              onClick={() => setPicked(p)}
              tabIndex={-1}
            >
              <title>{`${p.label}: ${p.pitch} Hz, ${p.wpm} wpm`}</title>
            </circle>
          );
        })}
      </svg>
      <p
        className="note"
        aria-live="polite"
        style={{ minHeight: "1.5em", margin: 0 }}
      >
        {hover
          ? `${hover.label}: ${hover.pitch} Hz, ${hover.wpm} wpm`
          : "Hover a voice to see it. Click it to open its card and jump to its row."}
      </p>
      {picked && (
        <aside
          className="voice-card"
          aria-label={`Voice card: ${picked.label}`}
          style={{
            border: "1px solid var(--line)",
            borderRadius: "var(--radius-card)",
            background: "var(--bg-raised)",
            padding: 16,
            maxWidth: 560,
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: 12,
              alignItems: "start",
            }}
          >
            <div>
              <p
                className="tile__name"
                style={{ fontSize: "1.25rem", margin: 0 }}
              >
                <span
                  aria-hidden="true"
                  style={{
                    color: voiceColor(picked.family, picked.voiceId, theme)
                      .core,
                  }}
                >
                  ●{" "}
                </span>
                {picked.label}
              </p>
              <p className="tile__meta" style={{ margin: "4px 0 0" }}>
                {picked.languages}
                {picked.accent ? ` · ${picked.accent}` : ""}
              </p>
            </div>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setPicked(null)}
            >
              Close
            </button>
          </div>
          <dl className="kv" style={{ marginTop: 12 }}>
            <dt>Pitch</dt>
            <dd>{picked.pitch} Hz</dd>
            <dt>Speed</dt>
            <dd>{picked.wpm} words/min</dd>
            <dt>Licence</dt>
            <dd>
              {picked.licence} ·{" "}
              {picked.commercial ? "commercial use OK" : "non-commercial"}
            </dd>
          </dl>
          <p className="inline-link-row" style={{ marginTop: 12 }}>
            {picked.page && <a href={picked.page}>Model page</a>}
            <a href={picked.useHref} className="btn btn-primary">
              Use this voice
            </a>
          </p>
        </aside>
      )}
    </div>
  );
}

/** Normalised position in [-1, 1] for the 3D map: pitch, rate, and the model layer on z. */
function place(
  p: GalaxyPoint,
  layer: number,
  layers: number,
  all: GalaxyPoint[],
) {
  const xs = all.map((q) => q.pitch);
  const ys = all.map((q) => q.wpm);
  const x0 = Math.min(...xs);
  const x1 = Math.max(...xs);
  const y0 = Math.min(...ys);
  const y1 = Math.max(...ys);
  const norm = (v: number, a: number, b: number) =>
    ((v - a) / (b - a || 1)) * 2 - 1;
  return {
    x: norm(p.pitch, x0, x1),
    y: norm(p.wpm, y0, y1),
    z: layers > 1 ? (layer / (layers - 1)) * 1.2 - 0.6 : 0,
  };
}
