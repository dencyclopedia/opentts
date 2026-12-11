import { useEffect, useState } from "react";

export interface RaceRow {
  name: string;
  /** Measured time to first audio, seconds. */
  seconds: number;
}

/**
 * Speed race (docs/DESIGN.md §6.4): bars run to their measured time to first audio. Only the device
 * classes we measured are offered; the table next to it holds the same numbers.
 */
export default function Race({
  rows,
  device,
}: {
  rows: RaceRow[];
  device: string;
}) {
  const max = Math.max(...rows.map((r) => r.seconds), 1);
  const [run, setRun] = useState(0);
  const [go, setGo] = useState(false);
  useEffect(() => {
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reduce) return setGo(true);
    const t = requestAnimationFrame(() => setGo(true));
    return () => cancelAnimationFrame(t);
  }, [run]);
  const sorted = [...rows].sort((a, b) => a.seconds - b.seconds);
  return (
    <div>
      <div className="inline-link-row" style={{ marginTop: 0 }}>
        <span className="chips">
          <span style={{ borderColor: "var(--accent)" }}>{device}</span>
        </span>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => {
            setGo(false);
            setRun((r) => r + 1);
          }}
        >
          Replay
        </button>
      </div>
      <ol
        style={{
          listStyle: "none",
          padding: 0,
          margin: "16px 0 0",
          display: "grid",
          gap: 8,
        }}
        aria-label="Models in order of first audio"
      >
        {sorted.map((r) => (
          <li
            key={r.name}
            style={{
              display: "grid",
              gridTemplateColumns: "10rem 1fr 4.5rem",
              gap: 12,
              alignItems: "center",
            }}
          >
            <span>{r.name}</span>
            <span
              style={{
                background: "var(--bg-sunken)",
                borderRadius: 999,
                height: 14,
                overflow: "hidden",
              }}
            >
              <span
                style={{
                  display: "block",
                  height: "100%",
                  width: go ? `${(r.seconds / max) * 100}%` : "0%",
                  background: "var(--accent)",
                  transition: "width 1.2s cubic-bezier(.2,.7,.2,1)",
                }}
              />
            </span>
            <span
              style={{ fontFamily: "var(--font-mono)", textAlign: "right" }}
            >
              {r.seconds.toFixed(1)} s
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
