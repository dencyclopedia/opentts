// EPUB and plain-text import for the audiobook maker (docs/SITE-PLAN.md §3.8). No DOM needed, so it
// runs in tests: the package is a zip of XHTML files listed in the OPF "spine".
import { strFromU8, unzipSync } from "fflate";

interface Chapter {
  id: string;
  title: string;
  text: string;
}
export interface Book {
  title: string;
  chapters: Chapter[];
}

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  mdash: "—",
  ndash: "–",
  hellip: "…",
  lsquo: "‘",
  rsquo: "’",
  ldquo: "“",
  rdquo: "”",
};
/** The accented letters and signs of Latin-1 (U+00A0 to U+00FF), in code order: EPUB 2 files use them. */
const LATIN1 =
  "nbsp iexcl cent pound curren yen brvbar sect uml copy ordf laquo not shy reg macr deg plusmn sup2 sup3 acute micro para middot cedil sup1 ordm raquo frac14 frac12 frac34 iquest Agrave Aacute Acirc Atilde Auml Aring AElig Ccedil Egrave Eacute Ecirc Euml Igrave Iacute Icirc Iuml ETH Ntilde Ograve Oacute Ocirc Otilde Ouml times Oslash Ugrave Uacute Ucirc Uuml Yacute THORN szlig agrave aacute acirc atilde auml aring aelig ccedil egrave eacute ecirc euml igrave iacute icirc iuml eth ntilde ograve oacute ocirc otilde ouml divide oslash ugrave uacute ucirc uuml yacute thorn yuml".split(
    " ",
  );
const named = (e: string): string | undefined => {
  const i = LATIN1.indexOf(e);
  return (
    ENTITIES[e] ??
    (i >= 0 ? String.fromCharCode(160 + i) : ENTITIES[e.toLowerCase()])
  );
};
const decode = (s: string) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === "#") {
      const code =
        e[1]!.toLowerCase() === "x"
          ? parseInt(e.slice(2), 16)
          : parseInt(e.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code < 0x110000
        ? String.fromCodePoint(code)
        : m;
    }
    return named(e) ?? m;
  });

/** Readable text from (X)HTML: block tags become paragraph breaks, scripts and styles are dropped. */
export function htmlToText(html: string): string {
  const body = /<body[^>]*>([\s\S]*)<\/body>/i.exec(html)?.[1] ?? html;
  const t = body
    .replace(/<(script|style|head)[\s\S]*?<\/\1>/gi, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|h[1-6]|li|blockquote|tr|section|article)>/gi, "\n\n")
    .replace(/<[^>]+>/g, "");
  return decode(t)
    .replace(/[ \t\r\f\v]+/g, " ")
    .replace(/ ?\n ?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

const attr = (tag: string, name: string) =>
  new RegExp(`${name}\\s*=\\s*["']([^"']*)["']`, "i").exec(tag)?.[1];

function resolve(base: string, href: string): string {
  const parts = (base ? base + "/" + href : href).split("/");
  const out: string[] = [];
  for (const p of parts) {
    if (p === "..") out.pop();
    else if (p && p !== ".") out.push(p);
  }
  return decodeURIComponent(out.join("/"));
}

export class EpubError extends Error {}

export function parseEpub(bytes: Uint8Array, minChars = 200): Book {
  let files: Record<string, Uint8Array>;
  try {
    files = unzipSync(bytes);
  } catch {
    throw new EpubError("This is not a valid EPUB file.");
  }
  const text = (path: string) => {
    const f = files[path];
    return f ? strFromU8(f) : null;
  };
  const container = text("META-INF/container.xml");
  const opfPath =
    container &&
    attr(/<rootfile\b[^>]*>/i.exec(container)?.[0] ?? "", "full-path");
  const opf = opfPath ? text(opfPath) : null;
  if (!opfPath || !opf) throw new EpubError("The EPUB has no package file.");
  const dir = opfPath.includes("/")
    ? opfPath.slice(0, opfPath.lastIndexOf("/"))
    : "";

  const manifest = new Map<string, string>();
  for (const m of opf.matchAll(/<item\b[^>]*>/gi)) {
    const id = attr(m[0], "id");
    const href = attr(m[0], "href");
    const type = attr(m[0], "media-type") ?? "";
    // The navigation document is a list of links, not something to read aloud.
    const nav = /(^|\s)nav(\s|$)/.test(attr(m[0], "properties") ?? "");
    if (id && href && !nav && /x?html/i.test(type)) manifest.set(id, href);
  }
  const bookTitle = decode(
    /<dc:title[^>]*>([\s\S]*?)<\/dc:title>/i.exec(opf)?.[1]?.trim() ??
      "Untitled",
  );

  const pages: Chapter[] = [];
  for (const ref of opf.matchAll(/<itemref\b[^>]*>/gi)) {
    const idref = attr(ref[0], "idref");
    const href = idref && manifest.get(idref);
    if (!href) continue;
    const html = text(resolve(dir, href));
    if (!html) continue;
    const body = htmlToText(html);
    if (!body) continue;
    const heading = /<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/i.exec(html)?.[1];
    const title = heading ? htmlToText(heading).replace(/\s+/g, " ") : "";
    pages.push({ id: idref!, title, text: body });
  }
  // Very short pages are covers and blanks, unless the whole book is made of them (poems, picture books).
  const long = pages.filter((p) => p.text.length >= minChars);
  const chapters = (long.length ? long : pages).map((p, i) => ({
    ...p,
    title: p.title || `Section ${i + 1}`,
  }));
  if (!chapters.length)
    throw new EpubError("No readable text was found in this EPUB.");
  return { title: bookTitle, chapters };
}

/** Split long plain text at lines such as "Chapter 3" or "PART TWO". */
export function splitChapters(text: string, title = "Text"): Book {
  const re = /^(?:chapter|part|book|prologue|epilogue)\b[^\n]{0,60}$/gim;
  const marks = [...text.matchAll(re)].map((m) => ({
    at: m.index!,
    title: m[0].trim(),
  }));
  if (marks.length < 2)
    return { title, chapters: [{ id: "1", title, text: text.trim() }] };
  const chapters: Chapter[] = [];
  if (marks[0]!.at > 200)
    chapters.push({
      id: "0",
      title: "Beginning",
      text: text.slice(0, marks[0]!.at).trim(),
    });
  marks.forEach((m, i) => {
    const body = text.slice(m.at, marks[i + 1]?.at ?? text.length).trim();
    if (body.length > m.title.length)
      chapters.push({ id: String(i + 1), title: m.title, text: body });
  });
  return { title, chapters };
}
