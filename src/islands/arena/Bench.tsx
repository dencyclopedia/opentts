import { useRef, useState } from "react";
import { openSynth } from "../../tool/synth";

export interface BenchModel {
  id: string;
  name: string;
  /** Voice used for the test. */
  voice: string;
  /** Download size in bytes (0 for a model that ships with the page). */
  bytes: number;
  /** False for the rule-based synthesiser, which is not suggested as a voice. */
  neural: boolean;
  /** Real-time factor we measured on the lab machine, to compare with. */
  lab: number | null;
}

type Row =
  | { state: "wait" }
  | { state: "load" }
  | { state: "speak" }
  | { state: "done"; load: number; make: number; audio: number }
  | { state: "fail"; why: string };

const mb = (b: number) =>
  b < 1e6 ? `${Math.round(b / 1000)} KB` : `${Math.round(b / 1e6)} MB`;

/**
 * "How fast is my device?" (local only). Each chosen model is loaded in this browser, reads one
 * sentence and is timed. Nothing is sent anywhere: the result stays on this page.
 */
export default function Bench({
  models,
  text,
}: {
  models: BenchModel[];
  text: string;
}) {
  const [picked, setPicked] = useState<Set<string>>(
    () =>
      new Set(
        models.filter((m) => m.bytes <= 40e6 && m.bytes > 0).map((m) => m.id),
      ),
  );
  const [rows, setRows] = useState<Record<string, Row>>({});
  const [busy, setBusy] = useState(false);
  const stop = useRef<AbortController | null>(null);

  const set = (id: string, r: Row) => setRows((x) => ({ ...x, [id]: r }));
  const run = async () => {
    const ctl = new AbortController();
    stop.current = ctl;
    setBusy(true);
    const todo = models.filter((m) => picked.has(m.id));
    setRows(Object.fromEntries(todo.map((m) => [m.id, { state: "wait" }])));
    for (const m of todo) {
      if (ctl.signal.aborted) break;
      try {
        set(m.id, { state: "load" });
        const t0 = performance.now();
        const synth = await openSynth(m.id, {
          voiceId: m.voice,
          signal: ctl.signal,
        });
        const load = (performance.now() - t0) / 1000;
        try {
          set(m.id, { state: "speak" });
          await synth.speak(m.voice, "Hello.", {}, ctl.signal); // warm-up
          const t1 = performance.now();
          const pcm = await synth.speak(m.voice, text, {}, ctl.signal);
          const make = (performance.now() - t1) / 1000;
          set(m.id, {
            state: "done",
            load,
            make,
            audio: pcm.audio.length / pcm.sampleRate,
          });
        } finally {
          synth.close();
        }
      } catch (e) {
        if (ctl.signal.aborted) break;
        set(m.id, {
          state: "fail",
          why: e instanceof Error ? e.message : "failed",
        });
      }
    }
    setBusy(false);
  };

  const done = models.flatMap((m) => {
    const r = rows[m.id];
    return r?.state === "done"
      ? [{ m, rtf: r.make / r.audio, first: r.make }]
      : [];
  });
  // Recommendation: of the models that read faster than real time, the slowest one (most natural
  // voices tend to cost more compute); if none, the quickest.
  const real = done.filter((d) => d.m.neural);
  const fast = real.filter((d) => d.rtf < 1);
  const pick = fast.length
    ? fast.sort((a, b) => b.rtf - a.rtf)[0]
    : [...real].sort((a, b) => a.rtf - b.rtf)[0];

  return (
    <div className="bench">
      <fieldset disabled={busy} style={{ border: 0, padding: 0, margin: 0 }}>
        <legend className="bench__legend">
          Models to test (each downloads once, then stays on your device)
        </legend>
        <div className="chips">
          {models.map((m) => (
            <label key={m.id}>
              <input
                type="checkbox"
                checked={picked.has(m.id)}
                onChange={(e) => {
                  const n = new Set(picked);
                  if (e.target.checked) n.add(m.id);
                  else n.delete(m.id);
                  setPicked(n);
                }}
              />{" "}
              {m.name} · {m.bytes ? mb(m.bytes) : "built in"}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="inline-link-row">
        <button
          type="button"
          className="btn btn-primary"
          disabled={busy || picked.size === 0}
          onClick={() => void run()}
        >
          {busy ? "Testing…" : "Test my device"}
        </button>
        {busy && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => stop.current?.abort()}
          >
            Stop
          </button>
        )}
      </div>
      {Object.keys(rows).length > 0 && (
        <div className="datatable">
          <div className="datatable__scroll">
            <table>
              <caption>Your device, one sentence per model</caption>
              <thead>
                <tr>
                  <th scope="col">Model</th>
                  <th scope="col" className="is-num">
                    Result
                  </th>
                  <th scope="col" className="is-num">
                    Real-time factor
                  </th>
                  <th scope="col" className="is-num">
                    Our lab CPU
                  </th>
                </tr>
              </thead>
              <tbody>
                {models
                  .filter((m) => rows[m.id])
                  .map((m) => {
                    const r = rows[m.id]!;
                    return (
                      <tr key={m.id}>
                        <th scope="row" data-label="Model">
                          {m.name}
                        </th>
                        <td data-label="Result" className="is-num">
                          {r.state === "wait" && "waiting"}
                          {r.state === "load" && "downloading and loading…"}
                          {r.state === "speak" && "reading…"}
                          {r.state === "fail" && `could not run (${r.why})`}
                          {r.state === "done" &&
                            `${r.make.toFixed(1)} s to read ${r.audio.toFixed(1)} s of speech`}
                        </td>
                        <td data-label="Real-time factor" className="is-num">
                          {r.state === "done"
                            ? r.make / r.audio < 0.01
                              ? "under 0.01"
                              : (r.make / r.audio).toFixed(2)
                            : "–"}
                        </td>
                        <td data-label="Our lab CPU" className="is-num">
                          {m.lab === null ? "–" : m.lab.toFixed(2)}
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {pick && !busy && (
        <p className="bench__verdict" role="status">
          <strong>Suggested for this device: {pick.m.name}.</strong>{" "}
          {pick.rtf < 1
            ? `It makes speech ${(1 / pick.rtf).toFixed(1)} times faster than you can listen, so long texts finish early.`
            : `No model here beat real time on this device, and ${pick.m.name} was the quickest: long texts will take longer than listening to them.`}
        </p>
      )}
      <p className="note">
        A factor under 1 means the model makes speech faster than it plays. This
        runs on your device, with the single-threaded WASM engine, and one short
        sentence, so it is a rough guide. Nothing is uploaded: the result is
        shown here and not stored or sent.
      </p>
    </div>
  );
}
