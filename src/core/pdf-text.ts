// Turning PDF text items into readable text (docs/SITE-PLAN.md §3.8): lines, paragraphs, running
// headers and footers, and sections that fit the tool. Pure functions; pdf.js only supplies the items.

export interface PdfItem {
  str: string;
  /** Text matrix e and f: x and y of the baseline start in PDF units (y grows upward). */
  x: number;
  y: number;
  /** Font height. */
  h: number;
}

export interface PdfLine {
  text: string;
  y: number;
  h: number;
}

/** Group items into lines (same baseline within half a font height), left to right, top to bottom. */
export function buildLines(items: PdfItem[]): PdfLine[] {
  const rows: PdfItem[][] = [];
  for (const it of [...items]
    .filter((i) => i.str.trim() !== "")
    .sort((a, b) => b.y - a.y || a.x - b.x)) {
    const row = rows.find(
      (r) => Math.abs(r[0]!.y - it.y) <= Math.max(1, it.h * 0.5),
    );
    if (row) row.push(it);
    else rows.push([it]);
  }
  return rows.map((r) => {
    r.sort((a, b) => a.x - b.x);
    let text = "";
    for (const it of r)
      text +=
        (text && !/\s$/.test(text) && !/^\s/.test(it.str) ? " " : "") + it.str;
    return {
      text: text.replace(/\s+/g, " ").trim(),
      y: r[0]!.y,
      h: Math.max(...r.map((i) => i.h)),
    };
  });
}

const PAGE_NUMBER = /^\s*(page\s*)?\d{1,4}(\s*(of|\/)\s*\d{1,4})?\s*$/i;
const shape = (s: string) =>
  s.toLowerCase().replace(/\d+/g, "#").replace(/\s+/g, " ").trim();

/** The first and last lines of a page: two each, one each on very short pages. */
function edgeLines(p: PdfLine[]): PdfLine[] {
  const n = Math.min(2, Math.floor(p.length / 4));
  return n ? [...p.slice(0, n), ...p.slice(-n)] : [];
}

/**
 * Mark lines that are running headers or footers: a page number on its own at the top or bottom,
 * or the same text (digits ignored) as the first or last two lines of at least half of the pages
 * (needs 3 pages or more to judge).
 */
export function findFurniture(pages: PdfLine[][]): Set<string> {
  const edge = edgeLines;
  const counts = new Map<string, number>();
  for (const p of pages)
    for (const s of new Set(edge(p).map((l) => shape(l.text))))
      counts.set(s, (counts.get(s) ?? 0) + 1);
  const out = new Set<string>();
  if (pages.length >= 3)
    for (const [s, n] of counts) if (s && n >= pages.length / 2) out.add(s);
  return out;
}

export function pageText(
  lines: PdfLine[],
  furniture: Set<string>,
  skip: boolean,
): string {
  const edge = new Set(edgeLines(lines));
  const keep = lines.filter(
    (l) =>
      !skip ||
      !edge.has(l) ||
      (!PAGE_NUMBER.test(l.text) && !furniture.has(shape(l.text))),
  );
  let out = "";
  let prev: PdfLine | null = null;
  for (const l of keep) {
    if (!prev) out = l.text;
    else {
      const gap = prev.y - l.y;
      if (gap > prev.h * 1.8) out += "\n\n" + l.text;
      else if (/[a-z]-$/.test(out) && /^[a-z]/.test(l.text))
        out = out.slice(0, -1) + l.text;
      else out += " " + l.text;
    }
    prev = l;
  }
  return out;
}

/** Split text into sections of at most `max` characters, at paragraph or sentence ends. */
export function sections(text: string, max: number): string[] {
  const out: string[] = [];
  let rest = text.trim();
  while (rest.length > max) {
    const win = rest.slice(0, max);
    let cut = win.lastIndexOf("\n\n");
    if (cut < max * 0.5) {
      const m = [...win.matchAll(/[.!?…。！？]["')\]]?\s/g)].pop();
      cut = m ? m.index! + m[0].length : win.lastIndexOf(" ");
    }
    if (cut <= 0) cut = max;
    out.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) out.push(rest);
  return out;
}
