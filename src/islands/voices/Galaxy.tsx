import { useEffect, useMemo, useRef, useState } from "react";
import { voiceColor, type Theme } from "../../design/voiceColor";

export interface GalaxyPoint {
  /** Table row id this star links to. */
  id: string;
  family: string;
  modelId: string;
  voiceId: string;
  label: string;
  pitch: number;
  wpm: number;
}

const W = 720;
const H = 420;
const PAD = { l: 56, r: 16, t: 16, b: 44 };

/**
 * Voice Galaxy (docs/DESIGN.md §6.3), 2D version: every voice is a dot at its measured pitch and
 * speaking rate, coloured by its model. The full HTML table sits right below it and is the
 * accessible version; filters in the table's filter bar dim the non-matching dots.
 */
export default function Galaxy({ points }: { points: GalaxyPoint[] }) {
  const [theme, setTheme] = useState<Theme>("dark");
  const [visible, setVisible] = useState<Set<string> | null>(null);
  const [hover, setHover] = useState<GalaxyPoint | null>(null);
  const root = useRef<HTMLDivElement>(null);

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

  const { x, y, xs, ys } = useMemo(() => {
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
    const tick = (a: number, b: number) => {
      const out: number[] = [];
      for (let v = a; v <= b; v += 40) out.push(v);
      return out;
    };
    return { x, y, xs: tick(x0, x1), ys: tick(y0, y1) };
  }, [points]);

  const go = (p: GalaxyPoint) => {
    const row = document.getElementById(p.id);
    if (row) {
      row.scrollIntoView({ block: "center" });
      row.focus({ preventScroll: true });
    }
  };

  return (
    <div ref={root} className="galaxy">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="group"
        aria-label="Voice map: median pitch against speaking rate. The table below lists the same voices."
        style={{ width: "100%", height: "auto", display: "block" }}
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
              r={hover?.id === p.id ? 8 : 5}
              fill={c}
              opacity={on ? 0.9 : 0.12}
              style={{ cursor: "pointer", transition: "opacity .2s" }}
              onMouseEnter={() => setHover(p)}
              onMouseLeave={() => setHover(null)}
              onClick={() => go(p)}
            >
              <title>{`${p.label}: ${p.pitch} Hz, ${p.wpm} wpm`}</title>
            </circle>
          );
        })}
      </svg>
      <p className="note" aria-live="polite" style={{ minHeight: "1.5em" }}>
        {hover
          ? `${hover.label}: ${hover.pitch} Hz, ${hover.wpm} wpm (click to jump to its row)`
          : "Hover a dot to see the voice; click it to jump to its row in the table."}
      </p>
    </div>
  );
}
