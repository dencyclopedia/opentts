import { useEffect, useMemo, useState } from "react";
import {
  buildLines,
  findFurniture,
  pageText,
  sections,
  type PdfItem,
  type PdfLine,
} from "../../core/pdf-text";
import { TOOL_TEXT_CEILING } from "../../site.config";
import { PDF_TEXT_EN, type PdfText } from "./pdf-text";

const fill = (s: string, v: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (_, k: string) => String(v[k] ?? ""));

/** A whole document goes to the tool at once; it generates long texts piece by piece. */
const SECTION = TOOL_TEXT_CEILING - 1_000;

/**
 * Reads a PDF in the browser (pdf.js) and hands one section at a time to the tool below, which does
 * the speaking, the sentence highlight and the MP3 export. The file is never uploaded.
 */
export default function PdfLoader({ text = PDF_TEXT_EN }: { text?: PdfText }) {
  const [name, setName] = useState("");
  const [pages, setPages] = useState<PdfLine[][]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [skip, setSkip] = useState(true);
  const [from, setFrom] = useState(1);
  const [to, setTo] = useState(1);
  const [at, setAt] = useState(0);

  const furniture = useMemo(() => findFurniture(pages), [pages]);
  const texts = useMemo(
    () => pages.map((p) => pageText(p, furniture, skip)),
    [pages, furniture, skip],
  );
  const range = texts.slice(Math.max(0, from - 1), Math.max(from, to));
  const full = range.filter(Boolean).join("\n\n");
  const parts = useMemo(() => sections(full, SECTION), [full]);
  const empty = pages.length > 0 && texts.every((t) => !t.trim());
  const blank = texts.filter((t) => !t.trim()).length;

  useEffect(() => {
    if (!name) return;
    // An unreadable or scanned file clears the box: it must not read the previous document.
    window.dispatchEvent(
      new CustomEvent("tts:set-text", {
        detail: parts[Math.min(at, parts.length - 1)] ?? "",
      }),
    );
  }, [parts, at, name]);

  const open = async (file: File) => {
    setError("");
    setBusy(true);
    setPages([]);
    setName(file.name);
    try {
      const pdfjs = await import("pdfjs-dist");
      const worker = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url"))
        .default;
      pdfjs.GlobalWorkerOptions.workerSrc = worker;
      const doc = await pdfjs.getDocument({
        data: new Uint8Array(await file.arrayBuffer()),
      }).promise;
      const out: PdfLine[][] = [];
      for (let i = 1; i <= doc.numPages; i++) {
        const page = await doc.getPage(i);
        const content = await page.getTextContent();
        const items: PdfItem[] = [];
        for (const it of content.items) {
          if (!("str" in it)) continue;
          items.push({
            str: it.str,
            x: it.transform[4]!,
            y: it.transform[5]!,
            h: Math.abs(it.transform[3]!) || it.height || 10,
          });
        }
        out.push(buildLines(items));
      }
      setPages(out);
      setFrom(1);
      setTo(out.length);
      setAt(0);
    } catch (e) {
      setError(e instanceof Error ? e.message : text.error);
    }
    setBusy(false);
  };

  return (
    <div
      className="task"
      style={{ marginBottom: 16 }}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        const f = e.dataTransfer.files[0];
        if (f) void open(f);
      }}
    >
      <label className="dropzone">
        {text.choose}
        <input
          type="file"
          accept="application/pdf,.pdf"
          hidden
          onChange={(e) => e.target.files?.[0] && void open(e.target.files[0])}
        />
      </label>
      <span className="note" style={{ marginLeft: 12 }}>
        {busy ? text.reading : name || text.stays}
      </span>
      {error && (
        <p className="note" role="alert" style={{ color: "var(--bad)" }}>
          {error}
        </p>
      )}
      {pages.length > 0 && (
        <div style={{ marginTop: 16 }}>
          <div
            className="filterbar"
            style={{ position: "static", border: 0, padding: 0 }}
          >
            <label>
              {text.from}
              <input
                type="number"
                min={1}
                max={pages.length}
                value={from}
                onChange={(e) => {
                  setFrom(
                    Math.min(
                      Math.max(1, Number(e.target.value) || 1),
                      pages.length,
                    ),
                  );
                  setAt(0);
                }}
                style={{
                  width: 90,
                  background: "var(--bg-raised)",
                  border: "1px solid var(--line)",
                  borderRadius: 10,
                  padding: "8px 10px",
                  color: "var(--text)",
                }}
              />
            </label>
            <label>
              {text.to}
              <input
                type="number"
                min={1}
                max={pages.length}
                value={to}
                onChange={(e) => {
                  setTo(
                    Math.min(
                      Math.max(1, Number(e.target.value) || 1),
                      pages.length,
                    ),
                  );
                  setAt(0);
                }}
                style={{
                  width: 90,
                  background: "var(--bg-raised)",
                  border: "1px solid var(--line)",
                  borderRadius: 10,
                  padding: "8px 10px",
                  color: "var(--text)",
                }}
              />
            </label>
            <label className="check">
              <input
                type="checkbox"
                checked={skip}
                onChange={(e) => {
                  setSkip(e.target.checked);
                  setAt(0);
                }}
              />
              {text.skip}
            </label>
          </div>
          <p className="note" role="status">
            {fill(pages.length === 1 ? text.summaryOne : text.summary, {
              pages: pages.length,
              chars: full.length.toLocaleString(),
            })}
            {furniture.size && skip
              ? fill(furniture.size === 1 ? text.furniture1 : text.furnitureN, {
                  n: furniture.size,
                })
              : ""}
            {blank
              ? fill(blank === 1 ? text.blank1 : text.blankN, { n: blank })
              : ""}
          </p>
          {empty ? (
            <p className="empty">{text.scan}</p>
          ) : (
            parts.length > 1 && (
              <div className="row-fx" role="group" aria-label={text.group}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={at === 0}
                  onClick={() => setAt(at - 1)}
                >
                  {text.prev}
                </button>
                <span aria-live="polite">
                  {fill(text.section, {
                    n: Math.min(at, parts.length - 1) + 1,
                    total: parts.length,
                  })}
                </span>
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={at >= parts.length - 1}
                  onClick={() => setAt(at + 1)}
                >
                  {text.next}
                </button>
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
}
