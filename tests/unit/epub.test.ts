import { strToU8, zipSync } from "fflate";
import { describe, expect, it } from "vitest";
import {
  EpubError,
  htmlToText,
  parseEpub,
  splitChapters,
} from "../../src/core/epub";

const long = (s: string) => (s + " ").repeat(40);

function makeEpub(): Uint8Array {
  return zipSync({
    "META-INF/container.xml": strToU8(
      `<?xml version="1.0"?><container><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>`,
    ),
    "OEBPS/content.opf": strToU8(
      `<package><metadata><dc:title>My &amp; Book</dc:title></metadata>
       <manifest>
         <item id="cover" href="cover.xhtml" media-type="application/xhtml+xml"/>
         <item id="c1" href="text/one.xhtml" media-type="application/xhtml+xml"/>
         <item id="c2" href="text/two.xhtml" media-type="application/xhtml+xml"/>
         <item id="img" href="a.png" media-type="image/png"/>
       </manifest>
       <spine><itemref idref="cover"/><itemref idref="c2"/><itemref idref="c1"/></spine></package>`,
    ),
    "OEBPS/cover.xhtml": strToU8("<html><body><h1>Cover</h1></body></html>"),
    "OEBPS/text/one.xhtml": strToU8(
      `<html><head><title>x</title></head><body><h1>The Start</h1><p>${long("It was a dark night.")}</p></body></html>`,
    ),
    "OEBPS/text/two.xhtml": strToU8(
      `<html><body><p>${long("Caf&#233; &amp; l&rsquo;eau&nbsp;too.")}</p></body></html>`,
    ),
  });
}

describe("parseEpub", () => {
  it("returns chapters in spine order, skipping short pages", () => {
    const book = parseEpub(makeEpub());
    expect(book.title).toBe("My & Book");
    expect(book.chapters.map((c) => c.id)).toEqual(["c2", "c1"]);
    expect(book.chapters[1]!.title).toBe("The Start");
    expect(book.chapters[0]!.title).toBe("Section 1");
  });
  it("decodes entities", () => {
    const t = parseEpub(makeEpub()).chapters[0]!.text;
    expect(t).toContain("Café & l’eau too.");
  });
  it("rejects files that are not EPUBs", () => {
    expect(() => parseEpub(strToU8("hello"))).toThrow(EpubError);
    expect(() => parseEpub(zipSync({ "a.txt": strToU8("x") }))).toThrow(
      /package/,
    );
  });
});

describe("parseEpub, small and older books", () => {
  const book = (manifest: string, files: Record<string, string>) =>
    zipSync({
      "META-INF/container.xml": strToU8(
        `<container><rootfile full-path="c.opf"/></container>`,
      ),
      "c.opf": strToU8(
        `<package><manifest>${manifest}</manifest><spine><itemref idref="nav"/><itemref idref="a"/><itemref idref="b"/></spine></package>`,
      ),
      ...Object.fromEntries(
        Object.entries(files).map(([k, v]) => [k, strToU8(v)]),
      ),
    });
  const item = (id: string, extra = "") =>
    `<item id="${id}" href="${id}.xhtml" media-type="application/xhtml+xml"${extra}/>`;
  it("reads a book made only of short chapters", () => {
    const b = parseEpub(
      book(item("a") + item("b"), {
        "a.xhtml": "<body><h1>One</h1><p>A short poem.</p></body>",
        "b.xhtml": "<body><p>Another.</p></body>",
      }),
    );
    expect(b.chapters.map((c) => c.title)).toEqual(["One", "Section 2"]);
  });
  it("never reads the navigation document aloud", () => {
    const b = parseEpub(
      book(item("nav", ' properties="nav"') + item("a"), {
        "nav.xhtml": `<body>${long("Chapter link")}</body>`,
        "a.xhtml": `<body>${long("The story.")}</body>`,
      }),
    );
    expect(b.chapters.map((c) => c.id)).toEqual(["a"]);
  });
  it("decodes the named accents of EPUB 2 files, keeping their case", () => {
    expect(htmlToText("<p>&Eacute;t&eacute; &szlig; &ntilde; &foo;</p>")).toBe(
      "Été ß ñ &foo;",
    );
  });
});

describe("htmlToText", () => {
  it("breaks paragraphs and drops scripts and styles", () => {
    expect(
      htmlToText(
        "<body><style>p{}</style><p>One</p><p>Two<br/>three</p><script>x()</script></body>",
      ),
    ).toBe("One\n\nTwo\nthree");
  });
});

describe("splitChapters", () => {
  it("splits at chapter headings", () => {
    const text = `Chapter 1\n${long("First.")}\n\nChapter 2\n${long("Second.")}`;
    const b = splitChapters(text, "T");
    expect(b.chapters.map((c) => c.title)).toEqual(["Chapter 1", "Chapter 2"]);
  });
  it("keeps one chapter when there are no headings", () => {
    expect(splitChapters("Just text.", "T").chapters).toHaveLength(1);
  });
});
